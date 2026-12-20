import 'server-only'
import { covers, LOCATIONS, type Location } from '@/lib/locations'
import { TOWN_TRADES, type TownTrade } from '@/lib/towns'

// Links between company check pages (/check/<number>) and the trade-in-place pages (/plumbers/high-wycombe), so
// search engines and people can move between "is this company sound?" and "who else does this work here?".
// Only register facts decide the link: the company's SIC codes and its registered office's postcode district.

// The SIC codes that clearly match a trade page. Anything vaguer (general building, roofing) gets no trade link
// rather than a misleading one.
const SIC_TRADES: Record<string, readonly string[]> = {
  '43210': ['electricians'],
  '43220': ['plumbers', 'heating-engineers'],
  '43290': ['handymen'],
  '43320': ['handymen'],
  '43341': ['handymen'],
  '43390': ['handymen'],
  '81300': ['gardeners'],
}

/** Trade pages for a company's SIC codes, first code first, without repeats. */
export function tradesForSic(sic: readonly string[]): TownTrade[] {
  const slugs = [...new Set(sic.flatMap(code => SIC_TRADES[code] ?? []))]
  return slugs.map(slug => TOWN_TRADES.find(t => t.slug === slug)).filter((t): t is TownTrade => Boolean(t))
}

/**
 * Hobwell services for a company's SIC codes, for matching guides and common jobs. As strict as the trade links,
 * plus roofing and accountancy, which have guides but no local trade page. Vague codes get nothing.
 */
export function servicesForSic(sic: readonly string[]): string[] {
  const services = tradesForSic(sic).map(t => t.service)
  if (sic.includes('43910')) services.push('Roofing & driveways')
  if (sic.includes('41202') || sic.includes('41201')) services.push('Building & extensions')
  if (sic.includes('81222')) services.push('Roof & driveway cleaning')
  if (sic.some(code => code.startsWith('6920'))) services.push('Accounting & tax')
  return [...new Set(services)]
}

/** The SIC codes that lead to this trade page, for listing a trade's local companies. */
export const sicForTrade = (tradeSlug: string) => Object.entries(SIC_TRADES).filter(([, slugs]) => slugs.includes(tradeSlug)).map(([code]) => code)

/** The most local place page for a postcode district: a town, else its county, else a city. */
export function placeForDistrict(outward: string | null): Location | null {
  if (!outward) return null
  const order: Location['kind'][] = ['town', 'county', 'city']
  for (const kind of order) {
    const place = LOCATIONS.find(l => l.kind === kind && covers(l, outward))
    if (place) return place
  }
  return null
}

/** Accountants and web developers have national pages rather than town ones. */
export function nationalPageForSic(sic: readonly string[]): { href: string; label: string } | null {
  if (sic.some(code => code.startsWith('6920'))) return { href: '/accountants', label: 'Compare checked accountants' }
  if (sic.some(code => ['62012', '62020', '62090', '63110', '63120', '74100'].includes(code))) return { href: '/web-developers', label: 'Compare checked web developers' }
  return null
}
