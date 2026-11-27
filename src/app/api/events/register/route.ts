import { NextRequest, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { eventRegistrationSchema } from "@/lib/validations"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import { revalidateDashboardCache } from "@/lib/cache"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`event-rsvp:${clientIp}`, {
      limit: 10,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please wait a minute." },
        { status: 429 }
      )
    }

    const body = await parseJsonBody(request)
    const validated = eventRegistrationSchema.parse(body)

    const event = await prisma.event.findFirst({
      where: validated.eventId
        ? { OR: [{ id: validated.eventId }, { slug: validated.slug }] }
        : { slug: validated.slug },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (!event.registrationOpen) {
      return NextResponse.json(
        {
          error:
            validated.locale === "ja"
              ? "現在、このイベントの登録は受け付けておりません。"
              : "Registration for this event is currently closed.",
        },
        { status: 400 }
      )
    }

    const normalizedEmail = validated.email
    const cleanName = validated.name
    const cleanPhone = validated.phone?.trim() || undefined
    const cleanNotes = validated.notes?.trim() || undefined

    let registrationId: string
    let alreadyRegistered = false

    const existing = await prisma.eventRegistration.findUnique({
      where: {
        eventId_email: {
          eventId: event.id,
          email: normalizedEmail,
        },
      },
    })

    if (existing) {
      alreadyRegistered = true
      const updated = await prisma.eventRegistration.update({
        where: { id: existing.id },
        data: {
          name: cleanName,
          phone: cleanPhone ?? existing.phone,
          notes: cleanNotes ?? existing.notes,
        },
      })
      registrationId = updated.id
    } else {
      try {
        const created = await prisma.eventRegistration.create({
          data: {
            eventId: event.id,
            slug: event.slug,
            name: cleanName,
            email: normalizedEmail,
            phone: cleanPhone ?? null,
            locale: validated.locale,
            notes: cleanNotes ?? null,
          },
        })
        registrationId = created.id
      } catch (err: unknown) {
        // Concurrent request inserted first; update the winning record atomically
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          alreadyRegistered = true
          const updated = await prisma.eventRegistration.update({
            where: {
              eventId_email: {
                eventId: event.id,
                email: normalizedEmail,
              },
            },
            data: {
              name: cleanName,
              ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
              ...(cleanNotes !== undefined ? { notes: cleanNotes } : {}),
            },
          })
          registrationId = updated.id
        } else {
          throw err
        }
      }
    }

    await revalidateDashboardCache()

    if (alreadyRegistered) {
      return NextResponse.json({
        success: true,
        alreadyRegistered: true,
        registrationId,
        message:
          validated.locale === "ja"
            ? "すでにこのイベントに登録されています。最新の情報に更新いたしました。"
            : `You are already registered for "${event.titleEn}"! Your contact details have been updated.`,
      })
    }

    return NextResponse.json({
      success: true,
      registrationId,
      message:
        validated.locale === "ja"
          ? "イベントへの参加登録が完了いたしました。"
          : `You have successfully registered for "${event.titleEn}".`,
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to submit event registration")
  }
}
