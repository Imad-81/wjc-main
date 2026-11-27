import path from "path"

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
])

export const ALLOWED_MEDIA_FOLDERS = [
  "uploads",
  "events",
  "gallery",
  "team",
  "hero",
  "hero-banner",
] as const

export type AllowedMediaFolder = (typeof ALLOWED_MEDIA_FOLDERS)[number]

const ALLOWED_FOLDER_SET = new Set<string>(ALLOWED_MEDIA_FOLDERS)

export function isAllowedMediaFolder(folder: string): folder is AllowedMediaFolder {
  return ALLOWED_FOLDER_SET.has(folder)
}

export function getImageMimeType(ext: string): string {
  switch (ext.toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg"
    case ".png":
      return "image/png"
    case ".webp":
      return "image/webp"
    case ".avif":
      return "image/avif"
    case ".gif":
      return "image/gif"
    default:
      return "application/octet-stream"
  }
}

export function sanitizeMediaFilename(name: string, ext: string): string {
  const base =
    path
      .basename(name, ext)
      .replace(/[^\w-]/g, "_")
      .replace(/_+/g, "_")
      .toLowerCase() || "upload"
  return `${base}_${Date.now()}${ext}`
}

export function isValidImageBuffer(buffer: Buffer): boolean {
  if (buffer.length < 12) return false
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return true
  // GIF: GIF87a or GIF89a
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) return true
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true
  }
  // AVIF: ....ftyp (ISO Base Media File Format)
  const headerSlice = buffer.subarray(4, 12).toString("ascii")
  if (headerSlice.includes("ftyp")) return true

  return false
}
