import 'server-only'
import { and, eq, gt, isNotNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch, jobBrief } from '@/lib/db/schema'

// The home repair prices report (/research/home-repair-prices): what checked professionals actually quoted on
// Hobwell in the last 12 months, by trade. It stays hidden until the data can carry it: a trade is only shown with
// enough quotes from enough different businesses that no single business sets "the price", and the report only
// publishes once several trades qualify. Until then the public gets a 404 and staff see a preview of its progress.

export const MIN_QUOTES = 10
export const MIN_BUSINESSES = 5
export const MIN_TRADES = 3

export type PriceRow = { service: string; quotes: number; businesses: number; median: number; low: number; high: number; ready: boolean }
export type PricesReport = { ready: boolean; rows: PriceRow[]; readyCount: number; generatedAt: string }

const pounds = (pence: number | null) => Math.round(Number(pence ?? 0) / 100)

export async function pricesReport(): Promise<PricesReport> {
  const rows = await db
    .select({
      service: jobBrief.service,
      quotes: sql<number>`count(*)::int`,
      businesses: sql<number>`count(distinct ${briefMatch.tradeUserId})::int`,
      median: sql<number | null>`percentile_cont(0.5) within group (order by ${briefMatch.quotePence})`,
      low: sql<number | null>`percentile_cont(0.25) within group (order by ${briefMatch.quotePence})`,
      high: sql<number | null>`percentile_cont(0.75) within group (order by ${briefMatch.quotePence})`,
    })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(and(isNotNull(briefMatch.quotePence), eq(briefMatch.quoteFlagged, false), gt(briefMatch.quotedAt, sql`now() - interval '365 days'`)))
    .groupBy(jobBrief.service)

  const shaped = rows
    .map(r => ({ service: r.service, quotes: r.quotes, businesses: r.businesses, median: pounds(r.median), low: pounds(r.low), high: pounds(r.high), ready: r.quotes >= MIN_QUOTES && r.businesses >= MIN_BUSINESSES }))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || b.quotes - a.quotes)
  const readyCount = shaped.filter(r => r.ready).length
  return { ready: readyCount >= MIN_TRADES, rows: shaped, readyCount, generatedAt: new Date().toISOString() }
}

/** Ready or not, without throwing: a database hiccup must never publish the page by accident. */
export const pricesReady = () => pricesReport().then(r => r.ready).catch(() => false)
