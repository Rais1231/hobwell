import 'server-only'
import { advancedSearch, chReady } from '@/lib/check/companies-house'
import { CURATED_SIC, outwardOf } from '@/lib/check/local-companies'
import { sendEmail } from '@/lib/email'
import { staffNewTradesEmail } from '@/lib/email-templates'
import { TOWNS } from '@/lib/towns'

// Mondays: trade companies registered on Companies House in the past week, in the postcode districts Hobwell's towns
// cover. A business that has just started has no customers or reviews yet, so it's the likeliest to want what Hobwell
// offers. Each one already has a Hobwell page (/check/<number>) to point them to. Only the trades homeowners hire
// (building 41xxx, specialist trades 43xxx, cleaning and gardens 81xxx): not accountants or web developers.

const TRADE_SIC = [...CURATED_SIC].filter(code => /^(41|43|81)/.test(code))

const TRADE_NAMES: Record<string, string> = {
  '41201': 'Builder', '41202': 'Builder', '43110': 'Demolition', '43120': 'Groundworks', '43210': 'Electrician',
  '43220': 'Plumbing and heating', '43290': 'Installation', '43310': 'Plastering', '43320': 'Joinery', '43330': 'Tiling and flooring',
  '43341': 'Painting', '43342': 'Glazing', '43390': 'Finishing trades', '43910': 'Roofing', '43991': 'Scaffolding',
  '43999': 'Specialist building', '81210': 'Cleaning', '81222': 'Specialist cleaning', '81300': 'Gardening and landscaping',
}

export type NewTrade = { number: string; name: string; trade: string; town: string; district: string; registered: string }

const titleCase = (name: string) => name.toLowerCase().replace(/\b([a-z])/g, letter => letter.toUpperCase()).replace(/\bLtd\b/, 'Ltd')

/** Trade companies registered in the last `days` days in a district one of Hobwell's towns covers. */
export async function newTradeCompanies(days = 7, now = new Date()): Promise<NewTrade[]> {
  const since = new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10)
  const seen = new Set<string>()
  const found: NewTrade[] = []
  for (const town of TOWNS) {
    const result = await advancedSearch({ company_status: 'active', sic_codes: TRADE_SIC.join(','), location: town.name, incorporated_from: since, size: '500' })
    if (!result.ok) continue
    const districts = new Set(town.districts.map(d => d.code))
    for (const item of result.items) {
      const district = outwardOf(item.registered_office_address?.postal_code)
      if (seen.has(item.company_number) || !districts.has(district)) continue
      seen.add(item.company_number)
      const trade = [...new Set((item.sic_codes ?? []).map(code => TRADE_NAMES[code]).filter(Boolean))].join(', ')
      found.push({ number: item.company_number, name: titleCase(item.company_name), trade: trade || 'Trade', town: town.name, district, registered: item.date_of_creation ?? since })
    }
  }
  return found.sort((a, b) => a.town.localeCompare(b.town) || b.registered.localeCompare(a.registered))
}

/** Mondays only. Sends nothing when no staff addresses are set, Companies House isn't configured or the week was empty. */
export async function sendNewTradesReport(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1 || !chReady()) return null
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  if (!staff.length) return null
  const companies = await newTradeCompanies(7, now)
  if (!companies.length) return 0
  // Imported here, not at the top: lib/postcards imports this file, so a top-level import would be circular.
  const { unsentPostcards } = await import('@/lib/postcards')
  const unsent = await unsentPostcards(companies.map(c => c.number)).then(list => list.length).catch(() => null)
  const email = staffNewTradesEmail(companies, link, unsent)
  const sent = await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  return sent.filter(Boolean).length
}
