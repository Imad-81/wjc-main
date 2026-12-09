import { unstable_cache } from "next/cache"
import { prisma } from "@/lib/prisma"
import { faculty as staticFaculty, studentLeadership as staticStudents, type TeamMember } from "@/data/team"
import { CACHE_TAGS } from "@/lib/cache"

/**
 * Raw DB query for team members (throws on DB error so failures are not cached).
 */
async function fetchTeamDataFromDb(): Promise<{
  faculty: TeamMember[]
  studentLeadership: TeamMember[]
}> {
  const dbMembers = await prisma.teamMember.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  })

  const mapMember = (m: (typeof dbMembers)[0]): TeamMember => ({
    id: m.id,
    name: m.name,
    role: { en: m.roleEn, ja: m.roleJa },
    subtitle: { en: m.subtitleEn, ja: m.subtitleJa },
    image: m.image,
    bio: m.bioEn ? { en: m.bioEn, ja: m.bioJa || m.bioEn } : undefined,
    scale: m.scale || undefined,
    hoverScale: m.hoverScale || undefined,
    position: m.position || undefined,
  })

  const faculty = dbMembers.filter((m) => m.category === "faculty").map(mapMember)
  const studentLeadership = dbMembers.filter((m) => m.category === "student").map(mapMember)

  return {
    faculty,
    studentLeadership,
  }
}

/**
 * Cached public team data (in-memory, TTL: 1 hr, purged on-demand via CACHE_TAGS.TEAM).
 */
const getCachedTeamData = unstable_cache(
  fetchTeamDataFromDb,
  ["public-team-data-v2"],
  {
    tags: [CACHE_TAGS.TEAM],
    revalidate: 3600,
  }
)

export async function getTeamData(): Promise<{
  faculty: TeamMember[]
  studentLeadership: TeamMember[]
}> {
  try {
    if (process.env.NODE_ENV === "development") {
      return await fetchTeamDataFromDb()
    }
    return await getCachedTeamData()
  } catch (err) {
    console.error("Error fetching team from DB, falling back to static disaster-recovery data:", err)
    return {
      faculty: staticFaculty,
      studentLeadership: staticStudents,
    }
  }
}
