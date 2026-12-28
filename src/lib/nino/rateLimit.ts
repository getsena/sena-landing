// In-memory sliding-window rate limiter for /api/nino.
//
// Best-effort and per instance: each serverless instance keeps its own counters, and they are lost
// on cold start, so the effective limit across the fleet is higher than the numbers below. It only
// slows down casual abuse from a single client. The hard ceiling on cost is the spend limit
// configured on the model provider's workspace, not this module.

export const WINDOW_MS = 10 * 60 * 1000
export const PER_IP_LIMIT = 20
export const GLOBAL_LIMIT = 600
const MAX_TRACKED_IPS = 5_000

const perIp = new Map<string, number[]>()
let global: number[] = []

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number }

function prune(hits: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS
  let i = 0
  while (i < hits.length && hits[i] <= cutoff) i++
  return i === 0 ? hits : hits.slice(i)
}

function retryAfter(hits: number[], now: number): number {
  return Math.max(1, Math.ceil((hits[0] + WINDOW_MS - now) / 1000))
}

// Drops idle entries so the map cannot grow without bound.
function evictIdle(now: number): void {
  if (perIp.size < MAX_TRACKED_IPS) return
  for (const [ip, hits] of perIp) {
    const kept = prune(hits, now)
    if (kept.length === 0) perIp.delete(ip)
    else perIp.set(ip, kept)
  }
  if (perIp.size >= MAX_TRACKED_IPS) {
    const oldest = perIp.keys().next().value
    if (oldest !== undefined) perIp.delete(oldest)
  }
}

export function checkRateLimit(ip: string, now: number = Date.now()): RateLimitResult {
  global = prune(global, now)
  if (global.length >= GLOBAL_LIMIT) return { ok: false, retryAfterSeconds: retryAfter(global, now) }

  const hits = prune(perIp.get(ip) ?? [], now)
  if (hits.length >= PER_IP_LIMIT) {
    perIp.set(ip, hits)
    return { ok: false, retryAfterSeconds: retryAfter(hits, now) }
  }

  if (!perIp.has(ip)) evictIdle(now)
  hits.push(now)
  perIp.set(ip, hits)
  global.push(now)
  return { ok: true }
}
