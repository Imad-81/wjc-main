import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdminSession } from "@/lib/auth-guard"
import { revalidateEventsCache } from "@/lib/cache"
import { eventUpdateSchema } from "@/lib/validations"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const { id } = await params
    const body = await parseJsonBody(request)
    const validated = eventUpdateSchema.parse(body)

    const existing = await prisma.event.findUnique({
      where: { id },
      select: { id: true, slug: true, tab: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: "The requested record was not found or has already been deleted.", code: "NOT_FOUND" },
        { status: 404 }
      )
    }

    const normalizeNullable = (val: string | null | undefined) =>
      val === undefined ? undefined : val === "" ? null : val

    const updated = await prisma.$transaction(async (tx) => {
      if (validated.isFeatured === true) {
        await tx.event.updateMany({
          where: { id: { not: id }, isFeatured: true },
          data: { isFeatured: false },
        })
      }

      const event = await tx.event.update({
        where: { id },
        data: {
          slug: validated.slug,
          tab: validated.tab,
          filter: validated.filter,
          isoDate: validated.isoDate,
          displayDateEn: validated.displayDateEn,
          displayDateJa: validated.displayDateJa,
          categoryEn: validated.categoryEn,
          categoryJa: validated.categoryJa,
          titleEn: validated.titleEn,
          titleJa: validated.titleJa,
          descriptionEn: validated.descriptionEn,
          descriptionJa: validated.descriptionJa,
          fullDescriptionEn: validated.fullDescriptionEn,
          fullDescriptionJa: validated.fullDescriptionJa,
          images: validated.images,
          locationEn: normalizeNullable(validated.locationEn),
          locationJa: normalizeNullable(validated.locationJa),
          timeEn: normalizeNullable(validated.timeEn),
          timeJa: normalizeNullable(validated.timeJa),
          isUpcoming: validated.isUpcoming,
          registrationOpen: validated.registrationOpen,
          isFeatured: validated.isFeatured,
          statusEn: normalizeNullable(validated.statusEn),
          statusJa: normalizeNullable(validated.statusJa),
          posterSrc: normalizeNullable(validated.posterSrc),
          displayOrder: validated.displayOrder,
        },
      })

      if (validated.slug && validated.slug !== existing.slug) {
        await tx.eventRegistration.updateMany({
          where: { eventId: id },
          data: { slug: event.slug },
        })
      }

      return event
    })

    // Revalidate both new and previous slug caches/routes
    await revalidateEventsCache(
      updated.slug,
      updated.slug !== existing.slug ? existing.slug : undefined
    )

    return NextResponse.json({ success: true, event: updated })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to update event")
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const { id } = await params
    const deleted = await prisma.event.delete({
      where: { id },
    })

    // Revalidate public cache and routes
    await revalidateEventsCache(deleted.slug)

    return NextResponse.json({ success: true, event: deleted })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to delete event")
  }
}
