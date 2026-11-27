import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { requireAdminSession } from "@/lib/auth-guard"
import { uploadToR2, isR2Configured } from "@/lib/r2"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { handleApiError, parseJsonBody } from "@/lib/api-errors"
import {
  ALLOWED_IMAGE_EXTENSIONS,
  getImageMimeType,
  isAllowedMediaFolder,
  isValidImageBuffer,
  sanitizeMediaFilename,
} from "@/lib/media-utils"

export const dynamic = "force-dynamic"

const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15MB

export async function POST(request: NextRequest) {
  try {
    const { error: authError } = await requireAdminSession()
    if (authError) return authError

    const clientIp = getClientIp(request)
    const limit = checkRateLimit(`upload:${clientIp}`, {
      limit: 60,
      windowMs: 60 * 1000,
    })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many uploads in a short period. Please wait a minute." },
        { status: 429 }
      )
    }

    const contentType = request.headers.get("content-type") || ""
    let fileBuffer: Buffer
    let fileName: string
    let folder = "uploads"

    if (contentType.includes("application/json")) {
      const body = (await parseJsonBody(request)) as {
        name?: unknown
        base64?: unknown
        folder?: unknown
      }

      if (typeof body?.base64 !== "string" || typeof body?.name !== "string" || !body.base64 || !body.name) {
        return NextResponse.json({ error: "Missing file data or name" }, { status: 400 })
      }

      if (typeof body.folder === "string" && body.folder) {
        folder = body.folder
      }

      const commaIdx = body.base64.indexOf(",")
      const base64Data = commaIdx !== -1 ? body.base64.slice(commaIdx + 1) : body.base64
      if (base64Data.length > Math.ceil((MAX_FILE_SIZE * 4) / 3) + 4) {
        return NextResponse.json({ error: "File exceeds 15MB size limit" }, { status: 400 })
      }
      fileBuffer = Buffer.from(base64Data, "base64")
      fileName = body.name
    } else {
      try {
        const formData = await request.formData()
        const file = formData.get("file") as File | null
        const targetFolder = formData.get("folder") as string | null

        if (!file) {
          return NextResponse.json({ error: "No file provided" }, { status: 400 })
        }

        if (file.size > MAX_FILE_SIZE) {
          return NextResponse.json({ error: "File exceeds 15MB size limit" }, { status: 400 })
        }

        if (targetFolder) {
          folder = targetFolder
        }

        fileName = file.name
        const arrayBuffer = await file.arrayBuffer()
        fileBuffer = Buffer.from(arrayBuffer)
      } catch (err: unknown) {
        console.error("FormData parse failure:", err)
        return NextResponse.json(
          { error: "Could not parse multipart body. Please try uploading again." },
          { status: 400 }
        )
      }
    }

    if (fileBuffer.length > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File exceeds 15MB size limit" }, { status: 400 })
    }

    const ext = path.extname(fileName).toLowerCase()
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Unsupported file extension (${ext || "none"}). Supported formats: JPG, PNG, WebP, AVIF, GIF.`,
        },
        { status: 400 }
      )
    }

    if (!isValidImageBuffer(fileBuffer)) {
      return NextResponse.json(
        { error: "Corrupted or invalid image file. Binary image verification failed." },
        { status: 400 }
      )
    }

    const safeFolder = isAllowedMediaFolder(folder) ? folder : "uploads"
    const uniqueName = sanitizeMediaFilename(fileName, ext)
    const mimeType = getImageMimeType(ext)

    // 1. Primary: Upload to Cloudflare R2 if configured
    if (isR2Configured) {
      const r2Key = `${safeFolder}/${uniqueName}`
      const uploadResult = await uploadToR2({
        key: r2Key,
        buffer: fileBuffer,
        contentType: mimeType,
      })

      return NextResponse.json({
        success: true,
        url: uploadResult.url,
        filename: uniqueName,
        storage: "r2",
      })
    }

    // 2. Fallback: Local filesystem (for offline development without R2 credentials)
    const publicDir = path.join(process.cwd(), "public", "images", safeFolder)
    await mkdir(publicDir, { recursive: true })

    const filePath = path.join(publicDir, uniqueName)
    await writeFile(filePath, fileBuffer)

    const publicUrl = `/images/${safeFolder}/${uniqueName}`
    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: uniqueName,
      storage: "local",
    })
  } catch (error: unknown) {
    return handleApiError(error, "Upload failed")
  }
}
