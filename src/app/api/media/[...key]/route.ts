import { NextRequest, NextResponse } from "next/server"
import { getR2ObjectStream, isR2Configured } from "@/lib/r2"
import { isAllowedMediaFolder } from "@/lib/media-utils"

export const dynamic = "force-dynamic"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  if (!isR2Configured) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 503 })
  }

  try {
    const { key: rawKeyParts } = await params
    if (!Array.isArray(rawKeyParts) || rawKeyParts.length === 0) {
      return NextResponse.json({ error: "Invalid media key" }, { status: 400 })
    }

    const keyParts: string[] = []
    for (const rawPart of rawKeyParts) {
      let decoded: string
      try {
        decoded = decodeURIComponent(rawPart)
      } catch {
        return NextResponse.json({ error: "Invalid media key encoding" }, { status: 400 })
      }
      if (
        !decoded ||
        decoded === "." ||
        decoded === ".." ||
        decoded.includes("/") ||
        decoded.includes("\\") ||
        decoded.includes("\0")
      ) {
        return NextResponse.json({ error: "Invalid media key" }, { status: 400 })
      }
      keyParts.push(decoded)
    }

    const topFolder = keyParts[0]
    if (!isAllowedMediaFolder(topFolder)) {
      return NextResponse.json({ error: "Invalid media folder" }, { status: 400 })
    }

    const key = keyParts.join("/")
    const object = await getR2ObjectStream(key)

    if (!object.Body) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    const headers = new Headers()
    if (object.ContentType) {
      headers.set("Content-Type", object.ContentType)
    }
    if (object.ContentLength) {
      headers.set("Content-Length", object.ContentLength.toString())
    }
    headers.set("Cache-Control", "public, max-age=31536000, immutable")
    headers.set("X-Content-Type-Options", "nosniff")

    const bodyWithWebStream = object.Body as {
      transformToWebStream?: () => ReadableStream<Uint8Array>
    }
    const bodyStream =
      typeof bodyWithWebStream.transformToWebStream === "function"
        ? bodyWithWebStream.transformToWebStream()
        : (object.Body as unknown as ReadableStream)

    return new NextResponse(bodyStream, {
      status: 200,
      headers,
    })
  } catch (error: unknown) {
    const err = error as { name?: string }
    if (err.name === "NoSuchKey") {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    console.error("R2 media fetch error:", error)
    return NextResponse.json({ error: "Failed to load media" }, { status: 500 })
  }
}
