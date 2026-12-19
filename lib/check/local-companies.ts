import 'server-only'
import { advancedSearch, type CompanyProfile } from '@/lib/check/companies-house'
import { TOWNS, type Town } from '@/lib/towns'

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

const COVERED_DISTRICTS = new Set(TOWNS.flatMap(town => town.districts.map(d => d.code)))
const outwardOf = (postcode?: string) => postcode?.trim().toUpperCase().split(/\s+/)[0] ?? ''

/**
 * Whether this company's page should be indexed: active, in a curated sector, registered in a covered area.
 * Deliberately the same test the sitemap's search applies ("active" status only), so no sitemap URL is ever
 * noindex. Every page that passes is in the sitemap too, unless the search's town match missed it.
 */
export function isCurated(profile: CompanyProfile) {
  if (profile.company_status !== 'active') return false
  if (!(profile.sic_codes ?? []).some(code => CURATED_SIC.has(code))) return false
  return COVERED_DISTRICTS.has(outwardOf(profile.registered_office_address?.postal_code))
}

export type LocalCompany = { number: string; incorporated: string | null }

/** Companies House caps one search at 5,000 results; a single town's districts come nowhere near that. */
export async function localCompanies(town: Town): Promise<LocalCompany[]> {
  const result = await advancedSearch({ company_status: 'active', sic_codes: [...CURATED_SIC].join(','), location: town.name, size: '5000' })
  if (!result.ok) return []
  const districts = new Set(town.districts.map(d => d.code))
  return result.items
    .filter(item => districts.has(outwardOf(item.registered_office_address?.postal_code)))
    .map(item => ({ number: item.company_number, incorporated: item.date_of_creation ?? null }))
}
