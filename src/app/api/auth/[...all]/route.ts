import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { toNextJsHandler } from "better-auth/next-js"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

const handler = toNextJsHandler(auth)

export const GET = handler.GET

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  const limit = checkRateLimit(`auth:${clientIp}`, {
    limit: 20,
    windowMs: 60 * 1000,
  })
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Please wait a minute." },
      { status: 429 }
    )
  }

  return handler.POST(request)
}
