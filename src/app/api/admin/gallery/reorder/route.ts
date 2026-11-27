import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { requireAdminSession } from "@/lib/auth-guard"
import { revalidateGalleryCache } from "@/lib/cache"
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

    await prisma.$transaction(async (tx) => {
      const orderCases = Prisma.join(
        items.map((i) => Prisma.sql`WHEN id = ${i.id} THEN ${i.displayOrder}`)
      )

      await tx.$executeRaw`
        UPDATE gallery_items
        SET
          "displayOrder" = CASE ${orderCases} ELSE "displayOrder" END,
          "updatedAt" = NOW()
        WHERE id IN (${Prisma.join(idList)})
      `
    })

    // Revalidate public cache and routes
    await revalidateGalleryCache()

    return NextResponse.json({ success: true, count: items.length })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to reorder gallery")
  }
}
