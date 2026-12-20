import 'server-only'
import { and, eq, gt, inArray, isNotNull, or, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch, jobBrief } from '@/lib/db/schema'
import { covers, type Location } from '@/lib/locations'
import { openTrades, type OpenTrade } from '@/lib/open-standard'

// Real local numbers for the /<trade>/<location> pages. Everything is counted, never quoted: no customer wording,
// names or exact addresses, only service, postcode district and outcome (the same line /jobs-waiting draws).

/** Fewer quotes than this and the page shows no local quote range, so one job can't pass for "the local rate". */
export const MIN_QUOTES_FOR_RANGE = 5

export type LocalActivity = {
  /** Briefs posted in the last 12 months. */
  posted: number
  /** Of those, how many customers said went ahead. */
  wentAhead: number
  /** Posted briefs per postcode district, busiest first. */
  byDistrict: { code: string; count: number }[]
  /** Quotes sent on those briefs, in pounds, once there are enough to be meaningful. */
  quotes: { count: number; median: number; low: number; high: number } | null
}

const EMPTY: LocalActivity = { posted: 0, wentAhead: 0, byDistrict: [], quotes: null }

function inLocation(location: Location): SQL | undefined {
  const parts: SQL[] = []
  if (location.districts.length) parts.push(inArray(jobBrief.outward, location.districts.map(d => d.code)))
  if (location.postcodeAreas.length) parts.push(inArray(sql`substring(${jobBrief.outward} from '^[A-Z]+')`, [...location.postcodeAreas]))
  return parts.length ? or(...parts) : undefined
}

export async function localActivity(service: string, location: Location): Promise<LocalActivity> {
  const where = inLocation(location)
  if (!where) return EMPTY
  const recent = and(eq(jobBrief.service, service), gt(jobBrief.createdAt, sql`now() - interval '365 days'`), where)
  const [districts, outcomes, quotes] = await Promise.all([
    db.select({ code: jobBrief.outward, count: sql<number>`count(*)::int` }).from(jobBrief).where(recent).groupBy(jobBrief.outward),
    db
      .select({ wentAhead: sql<number>`count(distinct ${jobBrief.id})::int` })
      .from(jobBrief)
      .innerJoin(briefMatch, eq(briefMatch.briefId, jobBrief.id))
      .where(and(recent, eq(briefMatch.outcome, 'went_ahead'))),
    db
      .select({
        count: sql<number>`count(*)::int`,
        median: sql<number | null>`percentile_cont(0.5) within group (order by ${briefMatch.quotePence})`,
        low: sql<number | null>`percentile_cont(0.25) within group (order by ${briefMatch.quotePence})`,
        high: sql<number | null>`percentile_cont(0.75) within group (order by ${briefMatch.quotePence})`,
      })
      .from(briefMatch)
      .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
      .where(and(recent, isNotNull(briefMatch.quotePence), eq(briefMatch.quoteFlagged, false))),
  ])
  const byDistrict = districts.filter(d => d.code).map(d => ({ code: d.code as string, count: d.count })).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
  const q = quotes[0]
  const pounds = (pence: number | null) => Math.round(Number(pence ?? 0) / 100)
  return {
    posted: byDistrict.reduce((sum, d) => sum + d.count, 0),
    wentAhead: outcomes[0]?.wentAhead ?? 0,
    byDistrict,
    quotes: q && q.count >= MIN_QUOTES_FOR_RANGE ? { count: q.count, median: pounds(q.median), low: pounds(q.low), high: pounds(q.high) } : null,
  }
}

/** Listed businesses (open directory, ID and insurance checked) offering a service anywhere in a location. */
export const listedIn = (all: readonly OpenTrade[], location: Location, service?: string) =>
  all.filter(t => (!service || t.services.includes(service)) && t.areas.some(area => covers(location, area)))

/** Every listed business, or none if the directory can't be read: the pages still render as guidance. */
export const allListed = () =>
  openTrades().catch(error => {
    console.error('[local] listings unavailable', error instanceof Error ? error.message : '')
    return [] as OpenTrade[]
  })

export const activityOrEmpty = (service: string, location: Location) =>
  localActivity(service, location).catch(error => {
    console.error('[local] activity unavailable', error instanceof Error ? error.message : '')
    return EMPTY
  })
