import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { requireAdminSession } from "@/lib/auth-guard"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import { revalidateDashboardCache } from "@/lib/cache"
import { inquiryStatusEnum } from "@/lib/validations"

export const dynamic = "force-dynamic"

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" }

/**
 * Escapes a CSV cell and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
function escapeCsvCell(value: unknown): string {
  const raw = value == null ? "" : String(value)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${neutralized.replace(/"/g, '""')}"`
}

const patchInquirySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("inquiries"),
    id: z.string().trim().min(1),
    status: inquiryStatusEnum,
  }),
  z.object({
    type: z.literal("subscribers"),
    id: z.string().trim().min(1),
    isActive: z.boolean(),
  }),
])

const deleteInquirySchema = z.object({
  type: z.enum(["subscribers", "registrations", "inquiries"]),
  id: z.string().trim().min(1),
})

export async function GET(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const { searchParams } = new URL(request.url)
    const format = searchParams.get("format")
    const type = searchParams.get("type") || "subscribers"

    // 1. CSV Export Mode
    if (format === "csv") {
      const dateStamp = new Date().toISOString().split("T")[0]

      if (type === "subscribers") {
        const subscribers = await prisma.newsletterSubscriber.findMany({
          orderBy: { createdAt: "desc" },
        })
        const csvRows = [
          ["ID", "Email", "Locale", "Active", "Created At"].map(escapeCsvCell),
          ...subscribers.map((s) =>
            [s.id, s.email, s.locale, s.isActive ? "Yes" : "No", s.createdAt.toISOString()].map(
              escapeCsvCell
            )
          ),
        ]
        return new NextResponse(csvRows.map((r) => r.join(",")).join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="wjc-newsletter-subscribers-${dateStamp}.csv"`,
          },
        })
      }

      if (type === "registrations") {
        const registrations = await prisma.eventRegistration.findMany({
          orderBy: { createdAt: "desc" },
        })
        const csvRows = [
          ["ID", "Event Slug", "Name", "Email", "Phone", "Locale", "Notes", "Created At"].map(
            escapeCsvCell
          ),
          ...registrations.map((r) =>
            [
              r.id,
              r.slug,
              r.name,
              r.email,
              r.phone || "",
              r.locale,
              r.notes || "",
              r.createdAt.toISOString(),
            ].map(escapeCsvCell)
          ),
        ]
        return new NextResponse(csvRows.map((r) => r.join(",")).join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="wjc-event-registrations-${dateStamp}.csv"`,
          },
        })
      }

      if (type === "inquiries") {
        const inquiries = await prisma.inquiry.findMany({
          orderBy: { createdAt: "desc" },
        })
        const csvRows = [
          ["ID", "Name", "Email", "Program", "Status", "Locale", "Message", "Created At"].map(
            escapeCsvCell
          ),
          ...inquiries.map((inq) =>
            [
              inq.id,
              inq.name,
              inq.email,
              inq.program,
              inq.status,
              inq.locale,
              inq.message || "",
              inq.createdAt.toISOString(),
            ].map(escapeCsvCell)
          ),
        ]
        return new NextResponse(csvRows.map((r) => r.join(",")).join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="wjc-inquiries-${dateStamp}.csv"`,
          },
        })
      }

      return NextResponse.json(
        { error: "Invalid export type. Expected subscribers, registrations, or inquiries." },
        { status: 400 }
      )
    }

    // 2. Paginated JSON Admin Mode
    const rawPage = Number(searchParams.get("page") || "1")
    const rawLimit = Number(searchParams.get("limit") || "25")
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 25
    const q = (searchParams.get("q") || "").trim()
    const skip = (page - 1) * limit

    const subscriberWhere = q
      ? { email: { contains: q, mode: "insensitive" as const } }
      : undefined
    const registrationWhere = q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { slug: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : undefined
    const inquiryWhere = q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { program: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : undefined

    const [
      subscriberCount,
      registrationCount,
      inquiryCount,
      recentSubscribers,
      recentRegistrations,
      recentInquiries,
    ] = await Promise.all([
      prisma.newsletterSubscriber.count({ where: subscriberWhere }),
      prisma.eventRegistration.count({ where: registrationWhere }),
      prisma.inquiry.count({ where: inquiryWhere }),
      prisma.newsletterSubscriber.findMany({
        where: subscriberWhere,
        skip: type === "subscribers" ? skip : 0,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.eventRegistration.findMany({
        where: registrationWhere,
        skip: type === "registrations" ? skip : 0,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.inquiry.findMany({
        where: inquiryWhere,
        skip: type === "inquiries" ? skip : 0,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ])

    return NextResponse.json(
      {
        success: true,
        page,
        limit,
        counts: {
          subscribers: subscriberCount,
          registrations: registrationCount,
          inquiries: inquiryCount,
        },
        recentSubscribers,
        recentRegistrations,
        recentInquiries,
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error: unknown) {
    return handleApiError(error, "Failed to fetch inquiries data")
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const body = await parseJsonBody(request)
    const validated = patchInquirySchema.parse(body)

    if (validated.type === "inquiries") {
      const updated = await prisma.inquiry.update({
        where: { id: validated.id },
        data: { status: validated.status },
      })
      await revalidateDashboardCache()
      return NextResponse.json({ success: true, item: updated })
    }

    const updated = await prisma.newsletterSubscriber.update({
      where: { id: validated.id },
      data: { isActive: validated.isActive },
    })
    await revalidateDashboardCache()
    return NextResponse.json({ success: true, item: updated })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to update record")
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const body = await parseJsonBody(request)
    const { type, id } = deleteInquirySchema.parse(body)

    if (type === "subscribers") {
      await prisma.newsletterSubscriber.delete({ where: { id } })
    } else if (type === "registrations") {
      await prisma.eventRegistration.delete({ where: { id } })
    } else {
      await prisma.inquiry.delete({ where: { id } })
    }

    await revalidateDashboardCache()
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to delete record")
  }
}
