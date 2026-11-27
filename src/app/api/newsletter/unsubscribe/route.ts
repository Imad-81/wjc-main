import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { newsletterUnsubscribeSchema } from "@/lib/validations"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import { revalidateDashboardCache } from "@/lib/cache"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`newsletter-unsub:${clientIp}`, {
      limit: 6,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute." },
        { status: 429 }
      )
    }

    const body = await parseJsonBody(request)
    const validated = newsletterUnsubscribeSchema.parse(body)

    await prisma.newsletterSubscriber.updateMany({
      where: { email: validated.email },
      data: { isActive: false },
    })

    await revalidateDashboardCache()

    return NextResponse.json({
      success: true,
      message:
        validated.locale === "ja"
          ? "ニュースレターの配信停止を承りました。"
          : "You have been unsubscribed from the Japan Centre newsletter.",
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to unsubscribe from newsletter")
  }
}
