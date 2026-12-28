import 'server-only'
import { desc, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { letterScan } from '@/lib/db/schema'

// Letters to new local trade companies carry a QR code to /join?ref=L017, one code per letter, so staff can see
// which letters were opened and who to follow up. Only the code and counts are kept: no IP, device or visitor.
// The code-to-company list lives in the team's tracking sheet, not in the database.

// L: the original letters. A, B and C: the three hooks being tested (see lib/pages/join.ts), 30 letters each.
const LETTER_CODE = /^[LABC]\d{3}$/
const NOT_A_PERSON = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|embedly|headless|lighthouse/i

/** The letter code in a /join request, or null when it isn't a real visit from a letter. */
export function letterCode(req: Request): string | null {
  const code = new URL(req.url).searchParams.get('ref')?.trim().toUpperCase() ?? ''
  if (!LETTER_CODE.test(code)) return null
  const purpose = `${req.headers.get('sec-purpose') ?? ''} ${req.headers.get('purpose') ?? ''} ${req.headers.get('next-router-prefetch') ?? ''}`
  if (/prefetch|prerender/i.test(purpose)) return null
  if (NOT_A_PERSON.test(req.headers.get('user-agent') ?? '')) return null
  return code
}

export async function recordLetterScan(code: string) {
  try {
    await db
      .insert(letterScan)
      .values({ code })
      .onConflictDoUpdate({ target: letterScan.code, set: { scans: sql`${letterScan.scans} + 1`, lastScanAt: sql`now()` } })
  } catch (error) {
    console.warn('[letters] scan not recorded:', error instanceof Error ? error.message : error)
  }
}

/** For staff and the weekly report: every scanned letter, newest first, and how many were new this week. */
export async function letterScanSummary(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000)
  const [rows, [week]] = await Promise.all([
    db.select().from(letterScan).orderBy(desc(letterScan.lastScanAt)).limit(300),
    db.select({ n: sql<number>`count(*)::int` }).from(letterScan).where(gte(letterScan.firstScanAt, weekAgo)),
  ])
  const byHook = Object.fromEntries(['A', 'B', 'C', 'L'].map(h => [h, rows.filter(r => r.code.startsWith(h)).length]))
  return {
    lettersScanned: rows.length,
    byHook,
    newThisWeek: week?.n ?? 0,
    letters: rows.map(r => ({ code: r.code, scans: r.scans, firstScan: r.firstScanAt.toISOString().slice(0, 10), lastScan: r.lastScanAt.toISOString().slice(0, 10) })),
  }
}
