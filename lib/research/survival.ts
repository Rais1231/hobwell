import 'server-only'
import { TOWNS } from '@/lib/towns'
import { inBatches, search } from './closures'

// The new company survival report (/research/new-company-survival): of the building-trade limited companies set up
// in Hobwell's towns, how many were dissolved within two years of being formed. Counted from the Companies House
// register by each town's postcode districts, like the closures report.
//
// Only companies that have had a full two years are counted (formed from 1 January 2023 to 24 months before today),
// so the newest companies can't flatter the figure. "Closed within two years" means dissolved within 730 days of
// incorporation: often a voluntary strike-off, and some will never have traded, so it isn't reported as failure.

export const COHORT_FROM = '2023-01-01'
const TWO_YEARS = 730 * 86_400_000
const CACHE_MS = 24 * 60 * 60 * 1000
const INSOLVENT = new Set(['liquidation', 'administration', 'receivership', 'voluntary-arrangement', 'insolvency-proceedings'])

export type SurvivalTown = { slug: string; name: string; formed: number; closedWithin2: number; stillActive: number; insolventNow: number }
export type SurvivalReport = { from: string; to: string; generatedAt: string; towns: SurvivalTown[]; totals: Omit<SurvivalTown, 'slug' | 'name'> }

let cache: { at: number; report: SurvivalReport } | null = null

export async function survivalReport(): Promise<SurvivalReport> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.report
  const now = new Date()
  const to = new Date(now.getTime() - TWO_YEARS).toISOString().slice(0, 10)

  const perTown = await inBatches(TOWNS.map(town => async () => ({ town, hits: await search(town, { incorporated_from: COHORT_FROM, incorporated_to: to }) })), 3)
  const seen = new Map<string, (typeof perTown)[number]['hits'][number]>()
  const count = (hits: (typeof perTown)[number]['hits']) => ({
    formed: hits.length,
    closedWithin2: hits.filter(h => h.date_of_cessation && h.date_of_creation && Date.parse(h.date_of_cessation) - Date.parse(h.date_of_creation) <= TWO_YEARS).length,
    stillActive: hits.filter(h => h.company_status === 'active').length,
    insolventNow: hits.filter(h => INSOLVENT.has(h.company_status ?? '')).length,
  })
  const towns = perTown.map(t => {
    for (const h of t.hits) seen.set(h.company_number, h)
    return { slug: t.town.slug, name: t.town.name, ...count(t.hits) }
  })
  const report: SurvivalReport = { from: COHORT_FROM, to, generatedAt: now.toISOString(), towns, totals: count([...seen.values()]) }
  cache = { at: Date.now(), report }
  return report
}

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0)

/** "1 in 3" style, from the real share, rounded to the nearest whole N. */
export const oneIn = (part: number, whole: number) => (part ? `1 in ${Math.max(1, Math.round(whole / part))}` : 'none')
