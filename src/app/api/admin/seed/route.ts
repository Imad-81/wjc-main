import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { pastEvents } from "@/data/events"
import { upcomingEvents } from "@/data/events-extra"
import { galleryImages } from "@/data/gallery"
import { faculty, studentLeadership } from "@/data/team"
import { requireAdminSession } from "@/lib/auth-guard"
import { revalidateAllCache } from "@/lib/cache"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError } from "@/lib/api-errors"

export const dynamic = "force-dynamic"

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" }

function toCleanSlug(prefix: string, title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${prefix}-${base}`
}

export async function POST(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`admin-seed:${clientIp}`, {
      limit: 5,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Archive sync was triggered recently. Please wait a minute." },
        { status: 429 }
      )
    }

    // 1. Seed Flagship / Past Events (insert missing entries only)
    const eventsData = pastEvents.map((e, i) => ({
      slug: e.slug,
      tab: e.tab,
      filter: e.filter,
      isoDate: e.isoDate,
      displayDateEn: e.displayDate.en,
      displayDateJa: e.displayDate.ja,
      categoryEn: e.category.en,
      categoryJa: e.category.ja,
      titleEn: e.title.en,
      titleJa: e.title.ja,
      descriptionEn: e.description.en,
      descriptionJa: e.description.ja,
      fullDescriptionEn: e.fullDescription.en,
      fullDescriptionJa: e.fullDescription.ja,
      images: e.images,
      locationEn: e.location?.en || null,
      locationJa: e.location?.ja || null,
      timeEn: e.time?.en || null,
      timeJa: e.time?.ja || null,
      isUpcoming: false,
      isFeatured: e.slug === "kizuna-matsuri",
      displayOrder: i + 1,
    }))

    // 2. Seed Upcoming Events
    const upcomingData = upcomingEvents.map((ue, i) => ({
      slug: toCleanSlug("upcoming", ue.title.en),
      tab: "next",
      filter: "academic",
      isoDate: "2026-08-24",
      displayDateEn: ue.date.en,
      displayDateJa: ue.date.ja,
      categoryEn: ue.category.en,
      categoryJa: ue.category.ja,
      titleEn: ue.title.en,
      titleJa: ue.title.ja,
      descriptionEn: ue.description.en,
      descriptionJa: ue.description.ja,
      fullDescriptionEn: ue.description.en,
      fullDescriptionJa: ue.description.ja,
      images: ue.poster?.src ? [ue.poster.src] : [],
      isUpcoming: true,
      registrationOpen: ue.registrationOpen,
      statusEn: ue.status?.en || null,
      statusJa: ue.status?.ja || null,
      posterSrc: ue.poster?.src || null,
      displayOrder: 100 + i,
    }))

    const insertedEvents = await prisma.event.createMany({
      data: [...eventsData, ...upcomingData],
      skipDuplicates: true,
    })

    // 3. Seed Gallery Images
    const galleryData = galleryImages.map((item, i) => ({
      id: item.id,
      src: item.src,
      category: item.category,
      titleEn: item.title.en,
      titleJa: item.title.ja,
      dateEn: item.date.en,
      dateJa: item.date.ja,
      altEn: item.alt.en,
      altJa: item.alt.ja,
      span: item.span,
      displayOrder: i,
    }))

    const insertedGallery = await prisma.galleryItem.createMany({
      data: galleryData,
      skipDuplicates: true,
    })

    // 4. Seed Faculty & Students
    const facultyData = faculty.map((m, i) => ({
      id: m.id,
      name: m.name,
      roleEn: m.role.en,
      roleJa: m.role.ja,
      subtitleEn: m.subtitle.en,
      subtitleJa: m.subtitle.ja,
      image: m.image,
      bioEn: m.bio?.en || null,
      bioJa: m.bio?.ja || null,
      category: "faculty",
      scale: m.scale || null,
      hoverScale: m.hoverScale || null,
      position: m.position || null,
      displayOrder: i,
    }))

    const studentData = studentLeadership.map((m, i) => ({
      id: m.id,
      name: m.name,
      roleEn: m.role.en,
      roleJa: m.role.ja,
      subtitleEn: m.subtitle.en,
      subtitleJa: m.subtitle.ja,
      image: m.image,
      category: "student",
      scale: m.scale || null,
      hoverScale: m.hoverScale || null,
      position: m.position || null,
      displayOrder: 50 + i,
    }))

    const insertedTeam = await prisma.teamMember.createMany({
      data: [...facultyData, ...studentData],
      skipDuplicates: true,
    })

    const [eventsCount, galleryCount, teamCount] = await Promise.all([
      prisma.event.count(),
      prisma.galleryItem.count(),
      prisma.teamMember.count(),
    ])

    await revalidateAllCache()

    return NextResponse.json({
      success: true,
      inserted: {
        events: insertedEvents.count,
        gallery: insertedGallery.count,
        team: insertedTeam.count,
      },
      counts: {
        events: eventsCount,
        gallery: galleryCount,
        team: teamCount,
      },
      message: `Archive sync complete: inserted ${insertedEvents.count} events, ${insertedGallery.count} gallery photos, and ${insertedTeam.count} team members (totals: ${eventsCount} / ${galleryCount} / ${teamCount}).`,
    })
  } catch (error: unknown) {
    return handleApiError(error, "Seeding failed")
  }
}

export async function GET() {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const [eventsCount, galleryCount, teamCount] = await Promise.all([
      prisma.event.count(),
      prisma.galleryItem.count(),
      prisma.teamMember.count(),
    ])
    return NextResponse.json(
      {
        seeded: eventsCount > 0 || galleryCount > 0 || teamCount > 0,
        counts: { events: eventsCount, gallery: galleryCount, team: teamCount },
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error: unknown) {
    return handleApiError(error, "Failed to check seed status")
  }
}
