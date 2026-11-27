import { NextRequest, NextResponse } from "next/server"
import { readdir, stat, unlink } from "fs/promises"
import path from "path"
import { requireAdminSession } from "@/lib/auth-guard"
import { prisma } from "@/lib/prisma"
import { listR2Objects, deleteFromR2, isR2Configured } from "@/lib/r2"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_MEDIA_FOLDERS,
  isAllowedMediaFolder,
} from "@/lib/media-utils"

function resolveSafeR2Key(url: string): string | null {
  const r2PublicBase = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "")

  let key = ""
  if (url.startsWith("http://") || url.startsWith("https://")) {
    if (!r2PublicBase || !url.startsWith(`${r2PublicBase}/`)) {
      return null
    }
    key = url.slice(r2PublicBase.length + 1)
  } else if (url.startsWith("/api/media/")) {
    key = url.slice("/api/media/".length)
  } else if (url.startsWith("/images/")) {
    key = url.slice("/images/".length)
  } else {
    return null
  }

  const normalized = key.replace(/^\/+/, "")
  if (!normalized || normalized.includes("..")) {
    return null
  }

  const topFolder = normalized.split("/")[0]
  if (!isAllowedMediaFolder(topFolder)) {
    return null
  }

  return normalized
}

async function checkMediaReferences(url: string): Promise<string[]> {
  const candidates = new Set<string>([url])

  if (url.startsWith("http")) {
    try {
      const parsed = new URL(url)
      candidates.add(parsed.pathname)
      const subPath = parsed.pathname.replace(/^\/+/, "")
      candidates.add(`/${subPath}`)
      candidates.add(`/images/${subPath}`)
      candidates.add(`/api/media/${subPath}`)
    } catch {
      // ignore parse error
    }
  } else if (url.startsWith("/images/")) {
    const rawPath = url.replace(/^\/images\//, "")
    candidates.add(`/${rawPath}`)
    candidates.add(rawPath)
    candidates.add(`/api/media/${rawPath}`)
    if (process.env.R2_PUBLIC_URL) {
      candidates.add(`${process.env.R2_PUBLIC_URL.replace(/\/+$/, "")}/${rawPath}`)
    }
  } else if (url.startsWith("/api/media/")) {
    const rawPath = url.replace(/^\/api\/media\//, "")
    candidates.add(`/${rawPath}`)
    candidates.add(rawPath)
    candidates.add(`/images/${rawPath}`)
    if (process.env.R2_PUBLIC_URL) {
      candidates.add(`${process.env.R2_PUBLIC_URL.replace(/\/+$/, "")}/${rawPath}`)
    }
  }

  const candidateList = Array.from(candidates)

  const [referencingEvents, referencingPosters, referencingGallery, referencingTeam] = await Promise.all([
    prisma.event.findMany({
      where: { images: { hasSome: candidateList } },
      select: { titleEn: true, slug: true },
      take: 5,
    }),
    prisma.event.findMany({
      where: { posterSrc: { in: candidateList } },
      select: { titleEn: true, slug: true },
      take: 5,
    }),
    prisma.galleryItem.findMany({
      where: { src: { in: candidateList } },
      select: { titleEn: true },
      take: 5,
    }),
    prisma.teamMember.findMany({
      where: { image: { in: candidateList } },
      select: { name: true },
      take: 5,
    }),
  ])

  const references: string[] = []
  referencingEvents.forEach((e) => references.push(`Event: "${e.titleEn}" (${e.slug})`))
  referencingPosters.forEach((e) => references.push(`Event Poster: "${e.titleEn}" (${e.slug})`))
  referencingGallery.forEach((g) => references.push(`Gallery Item: "${g.titleEn}"`))
  referencingTeam.forEach((t) => references.push(`Team Member: "${t.name}"`))

  return references
}

export async function GET(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const { searchParams } = new URL(request.url)
    const rawFolderFilter = (searchParams.get("folder") || "").trim()

    if (rawFolderFilter && !isAllowedMediaFolder(rawFolderFilter)) {
      return NextResponse.json(
        { error: "Invalid media folder filter" },
        { status: 400 }
      )
    }

    const folderFilter = rawFolderFilter

    const mediaMap = new Map<
      string,
      { url: string; name: string; folder: string; size: number; mtime: number; source: "r2" | "local" }
    >()

    // 1. Fetch Cloudflare R2 objects if configured
    if (isR2Configured) {
      try {
        const r2Items = await listR2Objects(folderFilter || undefined)
        for (const item of r2Items) {
          mediaMap.set(item.key, {
            ...item,
            source: "r2",
          })
        }
      } catch (r2Err) {
        console.error("Error reading R2 media:", r2Err)
      }
    }

    // 2. Scan local filesystem in public/images/ (legacy assets)
    const basePublicDir = path.join(process.cwd(), "public", "images")
    const foldersToScan = folderFilter ? [folderFilter] : [...ALLOWED_MEDIA_FOLDERS]

    for (const f of foldersToScan) {
      const folderPath = path.join(basePublicDir, f)
      try {
        const files = await readdir(folderPath, { withFileTypes: true })
        for (const file of files) {
          if (file.isFile()) {
            const ext = path.extname(file.name).toLowerCase()
            if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
              const filePath = path.join(folderPath, file.name)
              const fileStat = await stat(filePath)
              const localKey = `${f}/${file.name}`
              if (!mediaMap.has(localKey)) {
                mediaMap.set(localKey, {
                  url: `/images/${f}/${file.name}`,
                  name: file.name,
                  folder: f,
                  size: fileStat.size,
                  mtime: fileStat.mtimeMs,
                  source: "local",
                })
              }
            }
          } else if (file.isDirectory()) {
            const subFolderPath = path.join(folderPath, file.name)
            try {
              const subFiles = await readdir(subFolderPath, { withFileTypes: true })
              for (const sf of subFiles) {
                if (sf.isFile()) {
                  const ext = path.extname(sf.name).toLowerCase()
                  if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
                    const filePath = path.join(subFolderPath, sf.name)
                    const fileStat = await stat(filePath)
                    const localKey = `${f}/${file.name}/${sf.name}`
                    if (!mediaMap.has(localKey)) {
                      mediaMap.set(localKey, {
                        url: `/images/${f}/${file.name}/${sf.name}`,
                        name: `${file.name}/${sf.name}`,
                        folder: `${f}/${file.name}`,
                        size: fileStat.size,
                        mtime: fileStat.mtimeMs,
                        source: "local",
                      })
                    }
                  }
                }
              }
            } catch {
              // skip unreadable directory
            }
          }
        }
      } catch {
        // directory does not exist, ignore
      }
    }

    const items = Array.from(mediaMap.values())
    items.sort((a, b) => b.mtime - a.mtime)

    return NextResponse.json({ success: true, items })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to scan media")
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const body = (await parseJsonBody(request)) as { url?: unknown }
    const url = typeof body?.url === "string" ? body.url.trim() : ""

    if (!url) {
      return NextResponse.json({ error: "Invalid image URL" }, { status: 400 })
    }

    const safeR2Key = resolveSafeR2Key(url)
    if (!safeR2Key) {
      return NextResponse.json(
        { error: "URL is outside allowed media storage paths" },
        { status: 400 }
      )
    }

    // 1. Strict Referential Integrity Check
    const activeReferences = await checkMediaReferences(url)
    if (activeReferences.length > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete image: it is currently referenced by ${activeReferences.length} item(s): ${activeReferences.join(", ")}. Please remove image references before deleting.`,
        },
        { status: 409 }
      )
    }

    let deletedFromR2 = false
    let deletedLocal = false

    // 2. If R2 is configured, delete from R2 and fail on unexpected storage errors
    if (isR2Configured) {
      try {
        await deleteFromR2(safeR2Key)
        deletedFromR2 = true
      } catch (r2Err: unknown) {
        const err = r2Err as { name?: string }
        if (err.name !== "NoSuchKey") {
          throw r2Err
        }
      }
    }

    // 3. If local file exists inside public/images/, remove it safely
    if (url.startsWith("/images/")) {
      const basePublicDir = path.resolve(process.cwd(), "public", "images")
      const targetFilePath = path.resolve(basePublicDir, safeR2Key)

      if (targetFilePath.startsWith(`${basePublicDir}${path.sep}`)) {
        try {
          await unlink(targetFilePath)
          deletedLocal = true
        } catch (fsErr: unknown) {
          const code = (fsErr as NodeJS.ErrnoException)?.code
          if (code !== "ENOENT") {
            throw fsErr
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
      storage: deletedFromR2 ? "r2" : deletedLocal ? "local" : "none",
    })
  } catch (error: unknown) {
    return handleApiError(error, "Failed to delete file")
  }
}
