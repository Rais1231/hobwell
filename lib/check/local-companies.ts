import 'server-only'
import { advancedSearch } from '@/lib/check/companies-house'
import type { Town } from '@/lib/towns'

// Active trade companies registered in a town's postcode districts, so their /check pages can be found in search.
// Limited companies only, from the public register. Sole traders aren't on it, so they never appear.

// The trades homeowners hire directly: building (41201/41202), specialist trades (43xxx), cleaning and gardens.
const HOME_TRADE_SIC = [
  '41201', '41202',
  '43110', '43120', '43210', '43220', '43290', '43310', '43320', '43330', '43341', '43342', '43390', '43910', '43991', '43999',
  '81210', '81222', '81300',
]

export type LocalCompany = { number: string; incorporated: string | null }

/** Companies House caps one search at 5,000 results; a single town's districts come nowhere near that. */
export async function localTradeCompanies(town: Town): Promise<LocalCompany[]> {
  const result = await advancedSearch({ company_status: 'active', sic_codes: HOME_TRADE_SIC.join(','), location: town.name, size: '5000' })
  if (!result.ok) return []
  const districts = new Set(town.districts.map(d => d.code))
  return result.items
    .filter(item => districts.has(item.registered_office_address?.postal_code?.trim().toUpperCase().split(/\s+/)[0] ?? ''))
    .map(item => ({ number: item.company_number, incorporated: item.date_of_creation ?? null }))
}
