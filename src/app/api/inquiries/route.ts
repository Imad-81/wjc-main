import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { inquiryCreateSchema } from "@/lib/validations"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import { revalidateDashboardCache } from "@/lib/cache"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`inquiry:${clientIp}`, {
      limit: 6,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many inquiry submissions. Please wait a minute." },
        { status: 429 }
      )
    }

    const body = await parseJsonBody(request)
    const validated = inquiryCreateSchema.parse(body)

    const inquiry = await prisma.inquiry.create({
      data: {
        name: validated.name,
        email: validated.email,
        program: validated.program,
        message: validated.message?.trim() || null,
        locale: validated.locale,
      },
    })

    await revalidateDashboardCache()

    return NextResponse.json({
      success: true,
      inquiryId: inquiry.id,
      message:
        validated.locale === "ja"
          ? "お問い合わせを受け付けました。担当者よりご連絡いたします。"
          : "Your expression of interest has been recorded. Our team will reach out shortly.",
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to submit inquiry")
  }
}
