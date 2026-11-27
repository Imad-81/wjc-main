import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isR2Configured } from "@/lib/r2"

export const dynamic = "force-dynamic"

export async function GET() {
  const storage = isR2Configured ? "r2" : "local"

  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({
      ok: true,
      database: "connected",
      storage,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Healthcheck DB failure:", error)
    return NextResponse.json(
      {
        ok: false,
        database: "unavailable",
        storage,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    )
  }
}
