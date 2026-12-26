import 'server-only'
import { advancedSearch, getProfile, type AdvancedHit } from '@/lib/check/companies-house'
import { inBatches, TRADE_GROUPS } from '@/lib/research/closures'
import { TOWNS, type Town } from '@/lib/towns'

// /research/high-wycombe-trades: the building trades in High Wycombe and the south Bucks towns around it, from the
// Companies House register. Rolling figures (the last 12 months, the last 7 days), so it reads as a weekly watchdog
// without anyone writing a post. Recomputed daily.
//
// "Longest-trading" lists only companies still active whose accounts and confirmation statement aren't overdue,
// checked one by one against their Companies House profile. It's a list of facts, not a recommendation.

export const AREA_TOWNS = ['high-wycombe', 'marlow', 'beaconsfield', 'amersham']
const TRADE_SIC = TRADE_GROUPS.flatMap(g => g.sic)
const INSOLVENT = 'liquidation,administration,receivership,voluntary-arrangement,insolvency-proceedings'
const CACHE_MS = 24 * 60 * 60 * 1000
const DAY = 86_400_000
const LONGEST = 10

type Hit = AdvancedHit & { date_of_cessation?: string }
export type AreaGroup = { label: string; active: number; established: number; newYear: number; dissolvedYear: number; insolvent: number }
export type AreaTown = { slug: string; name: string; active: number; established: number; newYear: number; dissolvedYear: number; insolvent: number }
export type LongTrading = { number: string; name: string; trade: string; town: string; since: string }
export type NewThisWeek = { number: string; name: string; trade: string; town: string; registered: string }
export type LocalTradesReport = {
  generatedAt: string
  yearFrom: string
  weekFrom: string
  towns: AreaTown[]
  groups: AreaGroup[]
  totals: Omit<AreaTown, 'slug' | 'name'>
  week: { registered: NewThisWeek[]; dissolved: number }
  longest: LongTrading[]
}

let cache: { at: number; report: LocalTradesReport } | null = null

const outward = (postcode?: string) => postcode?.trim().toUpperCase().split(/\s+/)[0] ?? ''
const groupOf = (sic: string[] = []) => TRADE_GROUPS.find(g => g.sic.some(code => sic.includes(code)))?.label ?? null
const titleCase = (name: string) => name.toLowerCase().replace(/\b([a-z])/g, l => l.toUpperCase()).replace(/\bLtd\b/, 'Ltd')

async function search(town: Town, params: Record<string, string>): Promise<Hit[]> {
  const result = await advancedSearch({ sic_codes: TRADE_SIC.join(','), location: town.name, size: '5000', ...params })
  if (!result.ok) throw new Error(`Companies House search failed for ${town.name}`)
  const districts = new Set(town.districts.map(d => d.code))
  return (result.items as Hit[]).filter(item => districts.has(outward(item.registered_office_address?.postal_code)) && groupOf(item.sic_codes))
}

export async function localTradesReport(now = new Date()): Promise<LocalTradesReport> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.report
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  const today = iso(now.getTime())
  const yearFrom = iso(now.getTime() - 365 * DAY)
  const weekFrom = iso(now.getTime() - 7 * DAY)
  const tenYearsAgo = iso(now.getTime() - 3652 * DAY)
  const towns = TOWNS.filter(t => AREA_TOWNS.includes(t.slug))

  const perTown = await inBatches(
    towns.map(town => async () => {
      const [active, newYear, dissolvedYear, insolvent] = await Promise.all([
        search(town, { company_status: 'active' }),
        search(town, { incorporated_from: yearFrom, incorporated_to: today }),
        search(town, { company_status: 'dissolved', dissolved_from: yearFrom, dissolved_to: today }),
        search(town, { company_status: INSOLVENT }),
      ])
      return { town, active, newYear, dissolvedYear, insolvent }
    }),
    2,
  )

  const established = (hits: Hit[]) => hits.filter(h => h.date_of_creation && h.date_of_creation <= tenYearsAgo).length
  const figures = (set: { active: Hit[]; newYear: Hit[]; dissolvedYear: Hit[]; insolvent: Hit[] }) => ({
    active: set.active.length,
    established: established(set.active),
    newYear: set.newYear.length,
    dissolvedYear: set.dissolvedYear.length,
    insolvent: set.insolvent.length,
  })
  // A company is counted once, even when two towns' searches both return it; it's credited to the first town.
  const townOf = new Map<string, string>()
  const unique = (key: 'active' | 'newYear' | 'dissolvedYear' | 'insolvent') => {
    const seen = new Map<string, Hit>()
    for (const t of perTown) for (const hit of t[key]) if (!seen.has(hit.company_number)) { seen.set(hit.company_number, hit); townOf.set(hit.company_number, t.town.name) }
    return [...seen.values()]
  }
  const all = { active: unique('active'), newYear: unique('newYear'), dissolvedYear: unique('dissolvedYear'), insolvent: unique('insolvent') }

  const groups = TRADE_GROUPS.map(g => {
    const only = (hits: Hit[]) => hits.filter(h => groupOf(h.sic_codes) === g.label)
    return { label: g.label, ...figures({ active: only(all.active), newYear: only(all.newYear), dissolvedYear: only(all.dissolvedYear), insolvent: only(all.insolvent) }) }
  }).filter(g => g.active + g.newYear + g.dissolvedYear + g.insolvent > 0)

  const registered = all.newYear
    .filter(h => (h.date_of_creation ?? '') >= weekFrom)
    .sort((a, b) => (b.date_of_creation ?? '').localeCompare(a.date_of_creation ?? ''))
    .map(h => ({ number: h.company_number, name: titleCase(h.company_name), trade: groupOf(h.sic_codes) ?? 'Building trade', town: townOf.get(h.company_number) ?? '', registered: h.date_of_creation ?? '' }))
  const dissolvedWeek = all.dissolvedYear.filter(h => (h.date_of_cessation ?? '') >= weekFrom).length

  // Oldest first, then each one's profile: still active, nothing overdue, no insolvency history.
  const oldest = [...all.active].filter(h => h.date_of_creation).sort((a, b) => a.date_of_creation!.localeCompare(b.date_of_creation!)).slice(0, 30)
  const profiles = await inBatches(oldest.map(h => async () => ({ hit: h, profile: await getProfile(h.company_number) })), 4)
  const longest = profiles
    .filter(({ profile }) => profile.ok && profile.data.company_status === 'active' && !profile.data.accounts?.overdue && !profile.data.confirmation_statement?.overdue && !profile.data.has_insolvency_history)
    .slice(0, LONGEST)
    .map(({ hit }) => ({ number: hit.company_number, name: titleCase(hit.company_name), trade: groupOf(hit.sic_codes) ?? 'Building trade', town: townOf.get(hit.company_number) ?? '', since: hit.date_of_creation! }))

  const report: LocalTradesReport = {
    generatedAt: now.toISOString(),
    yearFrom,
    weekFrom,
    towns: perTown.map(t => ({ slug: t.town.slug, name: t.town.name, ...figures(t) })),
    groups,
    totals: figures(all),
    week: { registered, dissolved: dissolvedWeek },
    longest,
  }
  cache = { at: Date.now(), report }
  return report
}
