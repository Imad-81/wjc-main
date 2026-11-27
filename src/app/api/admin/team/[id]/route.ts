import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdminSession } from "@/lib/auth-guard"
import { revalidateTeamCache } from "@/lib/cache"
import { teamUpdateSchema } from "@/lib/validations"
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
    const validated = teamUpdateSchema.parse(body)

    const normalizeNullable = (val: string | null | undefined) =>
      val === undefined ? undefined : val === "" ? null : val

    const updated = await prisma.teamMember.update({
      where: { id },
      data: {
        name: validated.name,
        roleEn: validated.roleEn,
        roleJa: validated.roleJa,
        subtitleEn: validated.subtitleEn,
        subtitleJa: validated.subtitleJa,
        image: validated.image,
        bioEn: normalizeNullable(validated.bioEn),
        bioJa: normalizeNullable(validated.bioJa),
        category: validated.category,
        scale: normalizeNullable(validated.scale),
        hoverScale: normalizeNullable(validated.hoverScale),
        position: normalizeNullable(validated.position),
        displayOrder: validated.displayOrder,
      },
    })

    // Revalidate public cache and routes
    await revalidateTeamCache()

    return NextResponse.json({ success: true, member: updated })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to update team member")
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
    const deleted = await prisma.teamMember.delete({
      where: { id },
    })

    // Revalidate public cache and routes
    await revalidateTeamCache()

    return NextResponse.json({ success: true, member: deleted })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to delete team member")
  }
}
