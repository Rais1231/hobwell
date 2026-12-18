import 'server-only'
import { pool } from '@/lib/db'

/** The visitor's address. On Vercel, x-real-ip is set by the platform and can't be faked by the visitor. */
export function clientIp(request: Request) {
  return request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

const memory = new Map<string, { count: number; resetAt: number }>()

function countInMemory(key: string, windowMs: number, now: number) {
  const entry = memory.get(key)
  if (!entry || entry.resetAt <= now) {
    if (memory.size > 5000) memory.clear()
    memory.set(key, { count: 1, resetAt: now + windowMs })
    return 1
  }
  entry.count += 1
  return entry.count
}

/**
 * Counts one request for `key` and reports whether it's over `max` in the current window.
 * Counts live in the database, so the limit holds across every server instance. If the database
 * can't be reached, it falls back to a per-instance count rather than blocking everyone.
 */
export async function limited(key: string, max: number, windowSeconds = 600) {
  const now = Date.now()
  const windowMs = windowSeconds * 1000
  try {
    const { rows } = await pool.query<{ count: number }>(
      `insert into request_limit (key, count, reset_at) values ($1, 1, $2)
       on conflict (key) do update set
         count = case when request_limit.reset_at <= $3 then 1 else request_limit.count + 1 end,
         reset_at = case when request_limit.reset_at <= $3 then $2 else request_limit.reset_at end
       returning count`,
      [key.slice(0, 200), now + windowMs, now],
    )
    // Now and then, clear out counters that ended more than a day ago.
    if (Math.random() < 0.01) void pool.query('delete from request_limit where reset_at < $1', [now - 86_400_000]).catch(() => {})
    return rows[0].count > max
  } catch {
    console.warn('[rate-limit] Database unavailable; using a per-instance limit.')
    return countInMemory(key, windowMs, now) > max
  }
}
