import { revalidateTag, revalidatePath } from "next/cache"

/**
 * Canonical Next.js Cache Tags
 */
export const CACHE_TAGS = {
  EVENTS: "events",
  GALLERY: "gallery",
  TEAM: "team",
  DASHBOARD: "dashboard-counts",
} as const

/**
 * Revalidates all event-related in-memory caches and public route renders.
 */
export async function revalidateEventsCache(slug?: string, previousSlug?: string) {
  try {
    revalidateTag(CACHE_TAGS.EVENTS, { expire: 0 })
    revalidateTag(CACHE_TAGS.DASHBOARD, { expire: 0 })

    const slugs = new Set([slug, previousSlug].filter((s): s is string => Boolean(s)))
    for (const s of slugs) {
      revalidateTag(`event-${s}`, { expire: 0 })
    }

    revalidatePath("/[locale]/events", "page")
    revalidatePath("/events")
    revalidatePath("/en/events")
    revalidatePath("/ja/events")
    revalidatePath("/[locale]", "page")
    revalidatePath("/")
    revalidatePath("/en")
    revalidatePath("/ja")

    for (const s of slugs) {
      revalidatePath(`/[locale]/events/${s}`, "page")
      revalidatePath(`/events/${s}`)
      revalidatePath(`/en/events/${s}`)
      revalidatePath(`/ja/events/${s}`)
    }
  } catch (error) {
    console.error("Error revalidating events cache:", error)
  }
}

/**
 * Revalidates all gallery-related in-memory caches and public route renders.
 */
export async function revalidateGalleryCache() {
  try {
    revalidateTag(CACHE_TAGS.GALLERY, { expire: 0 })
    revalidateTag(CACHE_TAGS.DASHBOARD, { expire: 0 })

    revalidatePath("/[locale]/gallery", "page")
    revalidatePath("/gallery")
    revalidatePath("/ja/gallery")
    revalidatePath("/en/gallery")
  } catch (error) {
    console.error("Error revalidating gallery cache:", error)
  }
}

/**
 * Revalidates all team-related in-memory caches and public route renders.
 */
export async function revalidateTeamCache() {
  try {
    revalidateTag(CACHE_TAGS.TEAM, { expire: 0 })
    revalidateTag(CACHE_TAGS.DASHBOARD, { expire: 0 })

    revalidatePath("/[locale]/team", "page")
    revalidatePath("/team")
    revalidatePath("/ja/team")
    revalidatePath("/en/team")
  } catch (error) {
    console.error("Error revalidating team cache:", error)
  }
}

/**
 * Revalidates admin dashboard metrics cache.
 */
export async function revalidateDashboardCache() {
  try {
    revalidateTag(CACHE_TAGS.DASHBOARD, { expire: 0 })
    revalidatePath("/admin")
  } catch (error) {
    console.error("Error revalidating dashboard cache:", error)
  }
}

/**
 * Revalidates every content cache tag and route (used for database sync/seed).
 */
export async function revalidateAllCache() {
  await Promise.all([
    revalidateEventsCache(),
    revalidateGalleryCache(),
    revalidateTeamCache(),
    revalidateDashboardCache(),
  ])
}
