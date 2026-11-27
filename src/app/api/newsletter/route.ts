import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { newsletterSubscribeSchema } from "@/lib/validations"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import { revalidateDashboardCache } from "@/lib/cache"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`newsletter:${clientIp}`, {
      limit: 6,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many subscription attempts. Please wait a minute." },
        { status: 429 }
      )
    }

    const body = await parseJsonBody(request)
    const validated = newsletterSubscribeSchema.parse(body)
    const normalizedEmail = validated.email

    await prisma.newsletterSubscriber.upsert({
      where: { email: normalizedEmail },
      update: {
        locale: validated.locale,
        isActive: true,
      },
      create: {
        email: normalizedEmail,
        locale: validated.locale,
        isActive: true,
      },
    })

    await revalidateDashboardCache()

    return NextResponse.json({
      success: true,
      message:
        validated.locale === "ja"
          ? "ニュースレターにご登録いただき、誠にありがとうございます。"
          : "Thank you for subscribing to the Japan Centre newsletter.",
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to subscribe to newsletter")
  }
}
