import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { requireAdminSession } from "@/lib/auth-guard"
import { revalidateEventsCache } from "@/lib/cache"
import { reorderSchema } from "@/lib/validations"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const body = await parseJsonBody(request)
    const { items } = reorderSchema.parse(body)
    const idList = items.map((item) => item.id)

    const updatedCount = await prisma.$transaction(async (tx) => {
      const orderCases = Prisma.join(
        items.map((i) => Prisma.sql`WHEN id = ${i.id} THEN ${i.displayOrder}`)
      )

      const hasFeatured = items.some((i) => typeof i.isFeatured === "boolean")
      if (hasFeatured) {
        if (items.some((i) => i.isFeatured === true)) {
          await tx.event.updateMany({
            where: { id: { notIn: idList }, isFeatured: true },
            data: { isFeatured: false },
          })
        }

        const featuredCases = Prisma.join(
          items.map((i) => Prisma.sql`WHEN id = ${i.id} THEN ${Boolean(i.isFeatured)}`)
        )
        return tx.$executeRaw`
          UPDATE events
          SET
            "displayOrder" = CASE ${orderCases} ELSE "displayOrder" END,
            "isFeatured" = CASE ${featuredCases} ELSE "isFeatured" END,
            "updatedAt" = NOW()
          WHERE id IN (${Prisma.join(idList)})
        `
      }

      return tx.$executeRaw`
        UPDATE events
        SET
          "displayOrder" = CASE ${orderCases} ELSE "displayOrder" END,
          "updatedAt" = NOW()
        WHERE id IN (${Prisma.join(idList)})
      `
    })

    if (updatedCount === 0) {
      return NextResponse.json(
        { error: "No matching events were found to reorder.", code: "NOT_FOUND" },
        { status: 404 }
      )
    }

    await revalidateEventsCache()

    return NextResponse.json({ success: true, count: updatedCount })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to reorder events")
  }
}
