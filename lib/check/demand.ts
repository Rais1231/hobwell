import 'server-only'
import { createHmac } from 'node:crypto'
import { and, eq, gte, lt, sql } from 'drizzle-orm'
import { getProfile } from '@/lib/check/companies-house'
import { outwardOf, qualifies } from '@/lib/check/local-companies'
import { db } from '@/lib/db'
import { companyDemand, companyLookup } from '@/lib/db/schema'
import { pingIndexNow } from '@/lib/indexnow'

// Demand-driven indexing: a company outside the covered towns joins the indexed /check set once MIN_VISITORS
// different people have checked it within WINDOW_DAYS, as long as it passes the same register test as every other
// indexed page (active, trading 2+ years, a sector Hobwell serves). Guardrails:
//   - lookups come from the check page in a real browser, through a bot-protected endpoint (app/api/check/seen)
//   - a visitor is a one-way hash of their connection that changes every month, never stored as an IP address
//   - at most DAILY_CAP companies are added a day, across the whole site
//   - the daily job re-checks every company added this way and removes any that stop qualifying

const MIN_VISITORS = 3
const WINDOW_DAYS = 30
const DAILY_CAP = 50

function visitorKey(req: Request) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) return null
  // The connection only, not the browser: switching browsers mustn't make one person count as several. People
  // sharing a connection count once, which errs on the side of indexing less.
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''
  if (!ip) return null
  const month = new Date().toISOString().slice(0, 7)
  return createHmac('sha256', secret).update(`company-lookup|${month}|${ip}`).digest('base64url').slice(0, 32)
}

/** Records one real visitor's check of a company, and indexes the company once enough people have. Never throws. */
export async function recordLookup(number: string, req: Request) {
  try {
    const visitor = visitorKey(req)
    if (!visitor) return
    const [added] = await db.insert(companyLookup).values({ companyNumber: number, visitor }).onConflictDoNothing().returning({ n: companyLookup.companyNumber })
    if (!added) return
    const [already] = await db.select({ n: companyDemand.companyNumber }).from(companyDemand).where(eq(companyDemand.companyNumber, number)).limit(1)
    if (already) return
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000)
    const [seen] = await db.select({ n: sql<number>`count(*)::int` }).from(companyLookup).where(and(eq(companyLookup.companyNumber, number), gte(companyLookup.createdAt, since)))
    if ((seen?.n ?? 0) < MIN_VISITORS) return
    const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z')
    const [added24] = await db.select({ n: sql<number>`count(*)::int` }).from(companyDemand).where(gte(companyDemand.promotedAt, today))
    if ((added24?.n ?? 0) >= DAILY_CAP) return
    const profile = await getProfile(number)
    if (!profile.ok || !qualifies(profile.data)) return
    const p = profile.data
    const [promoted] = await db
      .insert(companyDemand)
      .values({ companyNumber: number, name: p.company_name, district: outwardOf(p.registered_office_address?.postal_code) || null, sic: p.sic_codes ?? [], incorporated: p.date_of_creation ?? null })
      .onConflictDoNothing()
      .returning({ n: companyDemand.companyNumber })
    if (promoted) await pingIndexNow([`/check/${number}`])
  } catch (error) {
    console.warn('[demand] lookup not recorded:', error instanceof Error ? error.message : error)
  }
}

/**
 * Company checks across the whole site in the last WINDOW_DAYS days: one per person per company, from real browsers
 * (the homepage's proof line, runs/2026-12-31-weak-points.md). Fails soft to 0, which hides the line.
 */
export async function siteLookupCount() {
  try {
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000)
    const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(companyLookup).where(gte(companyLookup.createdAt, since))
    return row?.n ?? 0
  } catch {
    return 0
  }
}

/** How many different people checked a company in the last WINDOW_DAYS days, before this visit. Fails soft to 0. */
export async function lookupCount(number: string) {
  try {
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000)
    const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(companyLookup).where(and(eq(companyLookup.companyNumber, number), gte(companyLookup.createdAt, since)))
    return row?.n ?? 0
  } catch {
    return 0
  }
}

/** Whether a company is in the indexed set because people looked it up. Fails soft to false. */
export async function inDemand(number: string) {
  try {
    const [row] = await db.select({ n: companyDemand.companyNumber }).from(companyDemand).where(eq(companyDemand.companyNumber, number)).limit(1)
    return Boolean(row)
  } catch {
    return false
  }
}

/** Every company indexed on demand, for the sitemap and /check/companies. Fails soft to none. */
export async function demandCompanies() {
  try {
    return await db.select().from(companyDemand).orderBy(companyDemand.name)
  } catch {
    return []
  }
}

/**
 * Daily: re-checks every company indexed on demand against the register and removes any that no longer qualify
 * (closed, struck off, changed sector), so the sitemap never lists a page that's now noindex. Also prunes old
 * lookups. Returns how many were removed.
 */
export async function recheckDemand() {
  await db.delete(companyLookup).where(lt(companyLookup.createdAt, new Date(Date.now() - (WINDOW_DAYS + 1) * 86_400_000)))
  const rows = await db.select({ n: companyDemand.companyNumber }).from(companyDemand).where(lt(companyDemand.checkedAt, new Date(Date.now() - 20 * 3_600_000)))
  let removed = 0
  for (const { n } of rows.slice(0, 200)) {
    const profile = await getProfile(n)
    if (!profile.ok && profile.reason !== 'not-found') continue
    if (profile.ok && qualifies(profile.data)) {
      await db.update(companyDemand).set({ checkedAt: new Date() }).where(eq(companyDemand.companyNumber, n))
    } else {
      await db.delete(companyDemand).where(eq(companyDemand.companyNumber, n))
      removed++
    }
  }
  return removed
}

/**
 * Companies the most different people checked in the last WINDOW_DAYS that no business on Hobwell has claimed:
 * the ones to write to with letter hook D ("N people checked you"). For staff only.
 */
export async function mostChecked(limit = 15) {
  try {
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000)
    const rows = await db
      .select({ number: companyLookup.companyNumber, n: sql<number>`count(*)::int` })
      .from(companyLookup)
      .where(and(gte(companyLookup.createdAt, since), sql`not exists (select 1 from trade_account t where t.company_number = ${companyLookup.companyNumber})`))
      .groupBy(companyLookup.companyNumber)
      .having(sql`count(*) >= ${MIN_VISITORS}`)
      .orderBy(sql`count(*) desc`)
      .limit(limit)
    return rows
  } catch {
    return []
  }
}
