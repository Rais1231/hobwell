import 'server-only'
import { advancedSearch, type CompanyProfile } from '@/lib/check/companies-house'
import { CURATED_TOWNS, type Town } from '@/lib/towns'

// The curated set of company pages Hobwell asks search engines to index: active limited companies in the sectors
// Hobwell serves, registered in the postcode districts its towns cover. Every other /check page stays open to
// anyone who searches for it, but is marked noindex. Sole traders aren't on the register, so they never appear.
//
// One definition feeds both sides, so the sitemap never lists a page that says noindex:
//   - localCompanies() finds them for the sitemap (one Companies House search per town).
//   - isCurated() decides it for a single page, from that company's own register entry.

// The trades homeowners hire directly: building (41201/41202), specialist trades (43xxx), cleaning and gardens.
// Plus accountants (692xx) and web and software developers (62012, 62020, 62090, 63110, 63120, 74100).
export const CURATED_SIC = new Set([
  '41201', '41202',
  '43110', '43120', '43210', '43220', '43290', '43310', '43320', '43330', '43341', '43342', '43390', '43910', '43991', '43999',
  '81210', '81222', '81300',
  '69201', '69202', '69203',
  '62012', '62020', '62090', '63110', '63120', '74100',
])

// The towns always in the curated set. Others join automatically once enough checked businesses cover them
// (lib/check/coverage.ts), so the page-level test that knows about those is async: see app/check/[number].
const COVERED_DISTRICTS = new Set(CURATED_TOWNS.flatMap(town => town.districts.map(d => d.code)))
export const outwardOf = (postcode?: string) => postcode?.trim().toUpperCase().split(/\s+/)[0] ?? ''

/**
 * The register test every indexed company page passes, wherever it is: active, trading 2+ years, in a sector
 * Hobwell serves. Also used for companies indexed on demand (lib/check/demand.ts).
 */
export function qualifies(profile: CompanyProfile) {
  if (profile.company_status !== 'active' || !tradingLongEnough(profile.date_of_creation)) return false
  return (profile.sic_codes ?? []).some(code => CURATED_SIC.has(code))
}

/**
 * Whether this company's page should be indexed as part of an always-curated town: it qualifies and is registered
 * in one of those towns' districts. Deliberately the same test the sitemap's search applies ("active" status only),
 * so no sitemap URL is ever noindex.
 */
export function isCurated(profile: CompanyProfile) {
  return qualifies(profile) && COVERED_DISTRICTS.has(outwardOf(profile.registered_office_address?.postal_code))
}

// Only companies trading at least this long are indexed: newer ones have little public record to show yet.
// A company only gets older, so a page can join the curated set before the hourly sitemap does, never the reverse.
const MIN_YEARS = 2
function tradingLongEnough(incorporated?: string | null) {
  if (!incorporated) return false
  const cutoff = new Date()
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - MIN_YEARS)
  return incorporated <= cutoff.toISOString().slice(0, 10)
}

export type LocalCompany = { number: string; incorporated: string | null; name: string; sic: string[]; district: string }

// The sitemap and the town trade pages both ask for these, so one search per town is kept for a few hours.
const CACHE_MS = 6 * 60 * 60 * 1000
const cache = new Map<string, { at: number; value: LocalCompany[] }>()

/** Companies House caps one search at 5,000 results; a single town's districts come nowhere near that. */
export async function localCompanies(town: Town): Promise<LocalCompany[]> {
  const hit = cache.get(town.slug)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value
  const result = await advancedSearch({ company_status: 'active', sic_codes: [...CURATED_SIC].join(','), location: town.name, size: '5000' })
  if (!result.ok) return hit?.value ?? []
  const districts = new Set(town.districts.map(d => d.code))
  const value = result.items
    .filter(item => districts.has(outwardOf(item.registered_office_address?.postal_code)) && tradingLongEnough(item.date_of_creation))
    .map(item => ({ number: item.company_number, incorporated: item.date_of_creation ?? null, name: item.company_name, sic: item.sic_codes ?? [], district: outwardOf(item.registered_office_address?.postal_code) }))
  cache.set(town.slug, { at: Date.now(), value })
  return value
}
