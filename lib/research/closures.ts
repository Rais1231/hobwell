import 'server-only'
import { advancedSearch } from '@/lib/check/companies-house'
import { TOWNS, type Town } from '@/lib/towns'

// The trade closures report (/research/trade-closures): building-trade limited companies registered in each Hobwell
// town, from the Companies House register. Counted by the town's own postcode districts (a "Reading" address search
// also returns RG7 and RG10), so every number is reproducible from the public register.
//
// "Dissolved" includes owners closing a company voluntarily, so it's reported as closures, not failures. Insolvency
// (liquidation, administration, receivership, voluntary arrangement) is the sign of real financial distress.

export const TRADE_GROUPS: { label: string; sic: string[] }[] = [
  { label: 'Building and construction', sic: ['41201', '41202'] },
  { label: 'Plumbing and heating', sic: ['43220'] },
  { label: 'Electrical', sic: ['43210'] },
  { label: 'Roofing', sic: ['43910'] },
  { label: 'Joinery and carpentry', sic: ['43320'] },
  { label: 'Plastering', sic: ['43310'] },
  { label: 'Painting and glazing', sic: ['43341', '43342'] },
  { label: 'Floors and walls', sic: ['43330'] },
  { label: 'Demolition and groundwork', sic: ['43110', '43120', '43991'] },
  { label: 'Other building trades', sic: ['43290', '43390', '43999'] },
]
const TRADE_SIC = TRADE_GROUPS.flatMap(g => g.sic)
const INSOLVENT = 'liquidation,administration,receivership,voluntary-arrangement,insolvency-proceedings'
const CACHE_MS = 24 * 60 * 60 * 1000

export type Hit = { company_number: string; company_status?: string; date_of_creation?: string; date_of_cessation?: string; sic_codes?: string[]; registered_office_address?: { postal_code?: string } }
export type TownFigures = { slug: string; name: string; county: string; active: number; incorporated: number; dissolved: number; insolvent: number }
export type GroupFigures = { label: string; active: number; incorporated: number; dissolved: number; insolvent: number }
export type ClosuresReport = { from: string; to: string; generatedAt: string; towns: TownFigures[]; groups: GroupFigures[]; totals: Omit<TownFigures, 'slug' | 'name' | 'county'> }

let cache: { at: number; report: ClosuresReport } | null = null

const outwardOf = (postcode?: string) => postcode?.trim().toUpperCase().split(/\s+/)[0] ?? ''
const groupOf = (sic: string[] = []) => TRADE_GROUPS.find(g => g.sic.some(code => sic.includes(code)))?.label ?? null

/** Building-trade companies matching the search, registered in one of the town's own postcode districts. */
export async function search(town: Town, params: Record<string, string>): Promise<Hit[]> {
  const result = await advancedSearch({ sic_codes: TRADE_SIC.join(','), location: town.name, size: '5000', ...params })
  if (!result.ok) throw new Error(`Companies House search failed for ${town.name}`)
  const districts = new Set(town.districts.map(d => d.code))
  return (result.items as Hit[]).filter(item => districts.has(outwardOf(item.registered_office_address?.postal_code)))
}

/** Runs async jobs a few at a time, so 36 searches don't hit the Companies House rate limit all at once. */
export async function inBatches<T>(jobs: (() => Promise<T>)[], size = 4) {
  const out: T[] = []
  for (let i = 0; i < jobs.length; i += size) out.push(...(await Promise.all(jobs.slice(i, i + size).map(job => job()))))
  return out
}

/** The months at the start of a year that still report the whole of the year before. */
const FULL_YEAR_UNTIL_MONTH = 3

/**
 * The period the report covers: 1 January this year to today, except from January to March, when it covers the whole
 * of last year. Otherwise the figures would reset to almost nothing on 1 January, just when "the year in figures" is
 * most quoted.
 */
export function reportPeriod(now = new Date()) {
  const year = now.getUTCFullYear()
  if (now.getUTCMonth() < FULL_YEAR_UNTIL_MONTH) return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` }
  return { from: `${year}-01-01`, to: now.toISOString().slice(0, 10) }
}

/** The report for the current period (see reportPeriod). Cached for a day; throws if Companies House can't be read. */
export async function closuresReport(): Promise<ClosuresReport> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.report
  const now = new Date()
  const { from, to } = reportPeriod(now)

  const perTown = await inBatches(
    TOWNS.map(town => async () => {
      const [active, incorporated, dissolved, insolvent] = await Promise.all([
        search(town, { company_status: 'active' }),
        search(town, { incorporated_from: from, incorporated_to: to }),
        search(town, { company_status: 'dissolved', dissolved_from: from, dissolved_to: to }),
        search(town, { company_status: INSOLVENT }),
      ])
      return { town, active, incorporated, dissolved, insolvent }
    }),
    2,
  )

  const towns: TownFigures[] = perTown.map(t => ({ slug: t.town.slug, name: t.town.name, county: t.town.county, active: t.active.length, incorporated: t.incorporated.length, dissolved: t.dissolved.length, insolvent: t.insolvent.length }))
  // A company is counted once, even if two towns' searches both return it.
  const unique = (key: 'active' | 'incorporated' | 'dissolved' | 'insolvent') => {
    const seen = new Map<string, Hit>()
    for (const t of perTown) for (const hit of t[key]) seen.set(hit.company_number, hit)
    return [...seen.values()]
  }
  const all = { active: unique('active'), incorporated: unique('incorporated'), dissolved: unique('dissolved'), insolvent: unique('insolvent') }
  const groups: GroupFigures[] = TRADE_GROUPS.map(g => {
    const count = (hits: Hit[]) => hits.filter(h => groupOf(h.sic_codes) === g.label).length
    return { label: g.label, active: count(all.active), incorporated: count(all.incorporated), dissolved: count(all.dissolved), insolvent: count(all.insolvent) }
  }).filter(g => g.active + g.incorporated + g.dissolved + g.insolvent > 0)

  const report: ClosuresReport = {
    from,
    to,
    generatedAt: now.toISOString(),
    towns,
    groups,
    totals: { active: all.active.length, incorporated: all.incorporated.length, dissolved: all.dissolved.length, insolvent: all.insolvent.length },
  }
  cache = { at: Date.now(), report }
  return report
}

/** Dissolved this year per 100 companies still active, to one decimal place. */
export const closureRate = (f: { dissolved: number; active: number }) => (f.active ? Math.round((f.dissolved / f.active) * 1000) / 10 : 0)
