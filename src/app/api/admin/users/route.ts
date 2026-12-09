import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdminSession } from "@/lib/auth-guard"
import { hashPassword } from "better-auth/crypto"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { adminUserCreateSchema, adminUserDeleteSchema } from "@/lib/validations"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"

export const dynamic = "force-dynamic"

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" }

export async function GET() {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    })

    return NextResponse.json({ success: true, users }, { headers: NO_STORE_HEADERS })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to fetch users")
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error: authError, session } = await requireAdminSession()
    if (authError) return authError

    // Rate limit account creation to 10 per hour per IP
    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`admin-user-create:${clientIp}`, {
      limit: 10,
      windowMs: 60 * 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many admin accounts created. Please try again later." },
        { status: 429 }
      )
    }

    const body = await parseJsonBody(request)
    const { name, email: normalizedEmail, password } = adminUserCreateSchema.parse(body)

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })
    if (existing) {
      return NextResponse.json(
        { error: `An account with email "${normalizedEmail}" already exists` },
        { status: 409 }
      )
    }

    const hashedPassword = await hashPassword(password)

    const newUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          emailVerified: true,
          role: "admin",
        },
      })

      await tx.account.create({
        data: {
          userId: u.id,
          accountId: u.id,
          providerId: "credential",
          password: hashedPassword,
        },
      })

      return u
    })

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt,
      },
      message: `Administrator "${name}" provisioned successfully by ${session?.user?.email || "admin"}.`,
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to create administrator")
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { error: authError, session } = await requireAdminSession()
    if (authError) return authError

    const body = await parseJsonBody(request)
    const { id } = adminUserDeleteSchema.parse(body)

    if (session?.user?.id === id) {
      return NextResponse.json(
        { error: "You cannot delete your own active administrator account." },
        { status: 400 }
      )
    }

    const totalUsers = await prisma.user.count()
    if (totalUsers <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the sole remaining administrator account." },
        { status: 400 }
      )
    }

    const deleted = await prisma.user.delete({
      where: { id },
    })

    return NextResponse.json({
      success: true,
      message: `Administrator "${deleted.name}" removed successfully.`,
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to delete administrator")
  }
}
