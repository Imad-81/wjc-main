/**
 * In-memory sliding-window rate limiter for sensitive endpoints.
 */

interface RateLimitRecord {
  timestamps: number[]
}

const MAX_RATE_LIMIT_KEYS = 10_000
const rateLimitMap = new Map<string, RateLimitRecord>()

// Clean up stale IP records every 10 minutes
const cleanupTimer = setInterval(() => {
  const now = Date.now()
  for (const [key, record] of rateLimitMap.entries()) {
    record.timestamps = record.timestamps.filter((ts) => now - ts < 600_000)
    if (record.timestamps.length === 0) {
      rateLimitMap.delete(key)
    }
  }
}, 600_000)
cleanupTimer.unref?.()

/**
 * Extracts the client IP address from trusted proxy headers without collapsing
 * proxy chains into distinct buckets.
 */
export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim()
  if (cfIp) return cfIp

  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp

  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }

  return "local"
}

export interface RateLimitOptions {
  limit: number
  windowMs: number
}

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = { limit: 20, windowMs: 60 * 1000 }
): { allowed: boolean; remaining: number; resetMs: number } {
  const now = Date.now()
  const record = rateLimitMap.get(identifier) ?? { timestamps: [] }

  // Filter timestamps within window
  record.timestamps = record.timestamps.filter((ts) => now - ts < options.windowMs)

  if (record.timestamps.length >= options.limit) {
    const oldest = record.timestamps[0]
    const resetMs = options.windowMs - (now - oldest)
    return {
      allowed: false,
      remaining: 0,
      resetMs,
    }
  }

  if (!rateLimitMap.has(identifier) && rateLimitMap.size >= MAX_RATE_LIMIT_KEYS) {
    const oldestKey = rateLimitMap.keys().next().value
    if (oldestKey !== undefined) {
      rateLimitMap.delete(oldestKey)
    }
  }

  record.timestamps.push(now)
  rateLimitMap.set(identifier, record)

  return {
    allowed: true,
    remaining: options.limit - record.timestamps.length,
    resetMs: options.windowMs,
  }
}
