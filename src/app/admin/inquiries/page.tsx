"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Mail,
  Ticket,
  Search,
  Download,
  Loader2,
  Calendar,
  Phone,
  Globe,
  FileText,
  MessageSquare,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

interface Subscriber {
  id: string
  email: string
  locale: string
  isActive: boolean
  createdAt: string
}

interface Registration {
  id: string
  eventId: string
  slug: string
  name: string
  email: string
  phone: string | null
  locale: string
  notes: string | null
  createdAt: string
}

interface Inquiry {
  id: string
  name: string
  email: string
  program: string
  message: string | null
  locale: string
  status: "new" | "contacted" | "archived"
  createdAt: string
}

const PAGE_SIZE = 25

export default function AdminInquiriesPage() {
  const router = useRouter()
  const [tab, setTab] = useState<"subscribers" | "registrations" | "inquiries">("subscribers")
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [counts, setCounts] = useState({ subscribers: 0, registrations: 0, inquiries: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        type: tab,
        page: String(page),
        limit: String(PAGE_SIZE),
      })
      if (search.trim()) {
        params.set("q", search.trim())
      }
      const res = await fetch(`/api/admin/inquiries?${params.toString()}`, {
        cache: "no-store",
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load inquiries data")
      }
      setCounts(data.counts || { subscribers: 0, registrations: 0, inquiries: 0 })
      setSubscribers(data.recentSubscribers || [])
      setRegistrations(data.recentRegistrations || [])
      setInquiries(data.recentInquiries || [])
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to load inquiries data")
    } finally {
      setLoading(false)
    }
  }, [tab, page, search])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData()
    }, search ? 200 : 0)
    return () => clearTimeout(timer)
  }, [fetchData, search])

  const handleTabChange = (nextTab: "subscribers" | "registrations" | "inquiries") => {
    setTab(nextTab)
    setPage(1)
  }

  const handleInquiryStatus = async (id: string, status: Inquiry["status"]) => {
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "inquiries", id, status }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update inquiry status")
      }
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)))
      router.refresh()
    } catch (err: unknown) {
      alert((err as Error).message || "Failed to update inquiry status")
    }
  }

  const handleToggleSubscriber = async (id: string, isActive: boolean) => {
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "subscribers", id, isActive }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update subscriber status")
      }
      setSubscribers((prev) => prev.map((s) => (s.id === id ? { ...s, isActive } : s)))
      router.refresh()
    } catch (err: unknown) {
      alert((err as Error).message || "Failed to update subscriber status")
    }
  }

  const handleDelete = async (
    type: "subscribers" | "registrations" | "inquiries",
    id: string,
    label: string
  ) => {
    if (!confirm(`Delete "${label}"? This cannot be undone.`)) return
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      })
      const data = await res.json()
      if (data.success) {
        fetchData()
        router.refresh()
      } else {
        alert(data.error || "Delete failed")
      }
    } catch (err) {
      console.error("Failed to delete record:", err)
    }
  }

  const activeTotal =
    tab === "subscribers"
      ? counts.subscribers
      : tab === "registrations"
        ? counts.registrations
        : counts.inquiries
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono text-[#C9A84C] tracking-widest uppercase">
              Audience Inquiries
            </span>
            <span className="text-neutral-500">•</span>
            <span className="text-xs font-serif text-neutral-400 font-jp">名簿管理</span>
          </div>
          <h1 className="font-serif text-3xl text-[#F7F5F0]">Audience, RSVPs & Inquiries</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Browse newsletter subscribers, upcoming event RSVPs, and Join Us expressions of interest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/admin/inquiries?format=csv&type=subscribers"
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-white/[0.04] hover:bg-[#C9A84C]/15 border border-white/10 hover:border-[#C9A84C]/40 text-neutral-200 hover:text-white text-xs font-mono transition-colors"
          >
            <Download size={14} className="text-[#C9A84C]" />
            <span>Subscribers CSV</span>
          </a>
          <a
            href="/api/admin/inquiries?format=csv&type=registrations"
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-white/[0.04] hover:bg-[#C9A84C]/15 border border-white/10 hover:border-[#C9A84C]/40 text-neutral-200 hover:text-white text-xs font-mono transition-colors"
          >
            <Download size={14} className="text-[#C9A84C]" />
            <span>RSVPs CSV</span>
          </a>
          <a
            href="/api/admin/inquiries?format=csv&type=inquiries"
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-white/[0.04] hover:bg-[#C9A84C]/15 border border-white/10 hover:border-[#C9A84C]/40 text-neutral-200 hover:text-white text-xs font-mono transition-colors"
          >
            <Download size={14} className="text-[#C9A84C]" />
            <span>Inquiries CSV</span>
          </a>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleTabChange("subscribers")}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-mono uppercase tracking-wider transition-all cursor-pointer ${
              tab === "subscribers"
                ? "bg-[#C9A84C] text-black font-semibold shadow-[0_0_15px_rgba(201,168,76,0.2)]"
                : "bg-white/[0.04] text-neutral-400 hover:text-white border border-white/[0.08]"
            }`}
          >
            <Mail size={14} />
            <span>Subscribers ({counts.subscribers})</span>
          </button>

          <button
            onClick={() => handleTabChange("registrations")}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-mono uppercase tracking-wider transition-all cursor-pointer ${
              tab === "registrations"
                ? "bg-[#C9A84C] text-black font-semibold shadow-[0_0_15px_rgba(201,168,76,0.2)]"
                : "bg-white/[0.04] text-neutral-400 hover:text-white border border-white/[0.08]"
            }`}
          >
            <Ticket size={14} />
            <span>Event RSVPs ({counts.registrations})</span>
          </button>

          <button
            onClick={() => handleTabChange("inquiries")}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-mono uppercase tracking-wider transition-all cursor-pointer ${
              tab === "inquiries"
                ? "bg-[#C9A84C] text-black font-semibold shadow-[0_0_15px_rgba(201,168,76,0.2)]"
                : "bg-white/[0.04] text-neutral-400 hover:text-white border border-white/[0.08]"
            }`}
          >
            <MessageSquare size={14} />
            <span>Inquiries ({counts.inquiries})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={
              tab === "subscribers"
                ? "Search emails..."
                : tab === "registrations"
                  ? "Search attendees or events..."
                  : "Search inquiries..."
            }
            className="w-full pl-9 pr-3 py-2 text-xs rounded bg-[#141414] border border-white/10 text-[#F7F5F0] placeholder:text-neutral-600 focus:outline-none focus:border-[#C9A84C] font-mono"
          />
        </div>
      </div>

      {/* Table Content */}
      {error ? (
        <div className="p-8 text-center rounded-lg bg-rose-950/30 border border-rose-800/50 text-rose-300 font-mono text-xs">
          {error}
        </div>
      ) : loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-neutral-400 text-xs font-mono gap-2">
          <Loader2 size={24} className="animate-spin text-[#C9A84C]" />
          <span>Loading audience records...</span>
        </div>
      ) : tab === "subscribers" ? (
        subscribers.length === 0 ? (
          <div className="p-12 text-center rounded-lg bg-[#141414] border border-white/[0.08] text-neutral-400 font-mono text-xs">
            No newsletter subscribers found.
          </div>
        ) : (
          <div className="rounded-lg bg-[#141414] border border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#0E0E0E] text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Email Address</th>
                    <th className="py-3.5 px-6">Locale</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Subscribed Date</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {subscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-6 font-mono text-[#F7F5F0] font-medium flex items-center gap-2.5">
                        <Mail size={14} className="text-[#C9A84C]" />
                        <span>{s.email}</span>
                      </td>

                      <td className="py-4 px-6 font-mono text-neutral-300">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/[0.04] border border-white/10 uppercase text-[10px]">
                          <Globe size={11} />
                          <span>{s.locale}</span>
                        </span>
                      </td>

                      <td className="py-4 px-6 font-mono">
                        <button
                          type="button"
                          onClick={() => handleToggleSubscriber(s.id, !s.isActive)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] border cursor-pointer ${
                            s.isActive
                              ? "bg-emerald-950/40 border-emerald-700/50 text-emerald-300"
                              : "bg-neutral-900 border-white/10 text-neutral-400"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              s.isActive ? "bg-emerald-400" : "bg-neutral-500"
                            }`}
                          ></span>
                          <span>{s.isActive ? "Active" : "Unsubscribed"}</span>
                        </button>
                      </td>

                      <td className="py-4 px-6 font-mono text-neutral-400 text-[11px]">
                        {new Date(s.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete("subscribers", s.id, s.email)}
                          className="p-1.5 rounded hover:bg-rose-950/40 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Delete subscriber"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : tab === "registrations" ? (
        registrations.length === 0 ? (
          <div className="p-12 text-center rounded-lg bg-[#141414] border border-white/[0.08] text-neutral-400 font-mono text-xs">
            No event RSVPs found.
          </div>
        ) : (
          <div className="rounded-lg bg-[#141414] border border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#0E0E0E] text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Event Program</th>
                    <th className="py-3.5 px-6">Attendee Name</th>
                    <th className="py-3.5 px-6">Contact Email & Phone</th>
                    <th className="py-3.5 px-6">Attendee Notes</th>
                    <th className="py-3.5 px-6">Registered On</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {registrations.map((r) => (
                    <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-6 font-mono">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#C9A84C]/10 border border-[#C9A84C]/30 text-[#C9A84C] text-[11px]">
                          <Calendar size={13} />
                          <span className="font-semibold">{r.slug}</span>
                        </span>
                      </td>

                      <td className="py-4 px-6 font-medium text-[#F7F5F0]">{r.name}</td>

                      <td className="py-4 px-6 font-mono text-neutral-300">
                        <div>{r.email}</div>
                        {r.phone && (
                          <div className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5">
                            <Phone size={11} />
                            <span>{r.phone}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 text-neutral-400 max-w-xs truncate">
                        {r.notes ? (
                          <span title={r.notes} className="flex items-center gap-1 text-[11px]">
                            <FileText size={12} className="shrink-0 text-neutral-500" />
                            <span>{r.notes}</span>
                          </span>
                        ) : (
                          <span className="text-neutral-600">—</span>
                        )}
                      </td>

                      <td className="py-4 px-6 font-mono text-neutral-400 text-[11px]">
                        {new Date(r.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete("registrations", r.id, `${r.name} (${r.slug})`)}
                          className="p-1.5 rounded hover:bg-rose-950/40 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Delete registration"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : inquiries.length === 0 ? (
        <div className="p-12 text-center rounded-lg bg-[#141414] border border-white/[0.08] text-neutral-400 font-mono text-xs">
          No Join Us inquiries found.
        </div>
      ) : (
        <div className="rounded-lg bg-[#141414] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0E0E0E] text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Sender</th>
                  <th className="py-3.5 px-6">Program Interest</th>
                  <th className="py-3.5 px-6">Message</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Submitted On</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-medium text-[#F7F5F0]">{inq.name}</div>
                      <div className="font-mono text-[11px] text-neutral-400">{inq.email}</div>
                    </td>

                    <td className="py-4 px-6 font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#C9A84C]/10 border border-[#C9A84C]/30 text-[#C9A84C] text-[11px] uppercase">
                        {inq.program}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-neutral-300 max-w-xs truncate" title={inq.message || ""}>
                      {inq.message || <span className="text-neutral-600">—</span>}
                    </td>

                    <td className="py-4 px-6 font-mono">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          handleInquiryStatus(inq.id, e.target.value as Inquiry["status"])
                        }
                        className="px-2 py-1 rounded bg-[#0A0A0A] border border-white/10 text-xs text-neutral-200 focus:border-[#C9A84C] focus:outline-none"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>

                    <td className="py-4 px-6 font-mono text-neutral-400 text-[11px]">
                      {new Date(inq.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete("inquiries", inq.id, inq.name)}
                        className="p-1.5 rounded hover:bg-rose-950/40 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Delete inquiry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs font-mono text-neutral-400">
          <span>
            Page {page} of {totalPages} ({activeTotal} total records)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-white/[0.04] border border-white/10 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-white/[0.04] border border-white/10 disabled:opacity-30 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
