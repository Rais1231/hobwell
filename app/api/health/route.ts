import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

// For an external uptime monitor (UptimeRobot, Better Stack): 200 when the site can reach its database within a
// few seconds, 503 otherwise. Says nothing about the data itself.
export const dynamic = 'force-dynamic'

export async function GET() {
  const started = Date.now()
  try {
    await Promise.race([db.execute(sql`select 1`), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))])
    return Response.json({ ok: true, database: 'ok', ms: Date.now() - started }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  } catch (error) {
    console.error('[health] database check failed:', error instanceof Error ? error.message : error)
    return Response.json({ ok: false, database: 'unreachable', ms: Date.now() - started }, { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  }
}
