import type { MetadataRoute } from 'next'
import { curatedTowns } from '@/lib/check/coverage'
import { demandCompanies } from '@/lib/check/demand'
import { localCompanies } from '@/lib/check/local-companies'
import { publishedGuides } from '@/lib/cms'
import { listedIn } from '@/lib/local-data'
import { INDEX_MIN_LISTED, LOCATIONS, isIndexable, locationBySlug } from '@/lib/locations'
import { localGuideFor } from '@/lib/local-guides'
import { openTrades, type OpenTrade } from '@/lib/open-standard'
import { NATIONAL_SERVICES } from '@/lib/national-services'
import { quoteJobs } from '@/lib/quote-check'
import { pricesReady } from '@/lib/research/prices'
import { CURATED_TOWNS, TOWN_TRADES, TOWNS } from '@/lib/towns'

// Rebuilt hourly so newly listed businesses appear without a deploy.
export const revalidate = 3600

const origin = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://hobwell.co.uk')

// Only pages worth finding in search, and every one of them is indexable. Utility pages (contact, help,
// privacy) are left to ordinary links, and /brief is noindex (it's a form, not content), so it isn't listed.
const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/check', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/doorstep', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/check/companies', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/tools', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/quote-check', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/join', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/builder-contract', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/cis-vat-calculator', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/building-regs', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/listed-building-check', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/home-grants', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/tools/late-payment-interest', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/mtd-check', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/landlord-compliance', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/quote-analyser', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/tools/complaint-letter', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/tools/quote-widget', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/partners', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/tools/company-watch', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/guides', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/business', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/no-lead-fees', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/quote-links-extension', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/checkatrade-alternative', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/bark-alternative', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/mybuilder-alternative', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/rules', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/open', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/jobs-waiting', priority: 0.6, changeFrequency: 'daily' },
  { path: '/research', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/developers', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/research/trade-closures', priority: 0.7, changeFrequency: 'daily' },
  { path: '/research/high-wycombe-trades', priority: 0.7, changeFrequency: 'daily' },
  { path: '/research/new-company-survival', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/experiences', priority: 0.5, changeFrequency: 'monthly' },
]

// Local pages, following the thin-page rule in lib/locations.ts so the sitemap never lists a noindex page:
//   - /<trade> indexes and the UK-wide professional service pages, always
//   - /<trade>/<county>, always (regions rank first, before each town has businesses)
//   - /<trade>/<town or city>, once INDEX_MIN_LISTED listed businesses offer that trade there
//   - /<town> hubs, once INDEX_MIN_LISTED listed businesses of any trade cover the town
function localPages(records: OpenTrade[]) {
  const always = [
    ...TOWN_TRADES.map(trade => ({ path: `/${trade.slug}`, priority: 0.8 })),
    ...NATIONAL_SERVICES.map(s => ({ path: `/${s.slug}`, priority: 0.8 })),
  ]
  const tradePages = TOWN_TRADES.flatMap(trade =>
    LOCATIONS.filter(location => localGuideFor(trade.slug, location.slug) || isIndexable(location, listedIn(records, location, trade.service).length)).map(location => ({
      path: `/${trade.slug}/${location.slug}`,
      priority: location.kind === 'county' ? 0.8 : 0.7,
    })),
  )
  const hubs = TOWNS.filter(town => {
    const location = locationBySlug(town.slug)
    return location && listedIn(records, location).length >= INDEX_MIN_LISTED
  }).map(town => ({ path: `/${town.slug}`, priority: 0.8 }))
  return [...always, ...tradePages, ...hubs].map(page => ({ ...page, changeFrequency: 'weekly' as const }))
}

// Company pages: exactly the set /check/[number] marks "index, follow" (see isIndexed there). That's the curated
// local companies in the sectors Hobwell serves, plus companies a checked, listed business on Hobwell has claimed.
// Every other company page is noindex and never listed here, so Search Console sees no conflicts.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = origin()
  const [records, guides, curated, pricesLive, jobs] = await Promise.all([
    openTrades().catch(() => []),
    publishedGuides().catch(() => []),
    // Curated towns (always-on plus any that joined through coverage), and companies indexed on demand.
    curatedTowns()
      .catch(() => CURATED_TOWNS)
      .then(towns => Promise.all([...towns.map(town => localCompanies(town).catch(() => [])), demandCompanies().then(rows => rows.map(r => ({ number: r.companyNumber })))]))
      .then(lists => lists.flat().map(c => c.number)),
    pricesReady(),
    quoteJobs().catch(() => []),
  ])
  const companies = new Set([...curated, ...records.flatMap(trade => (trade.companyNumber ? [trade.companyNumber] : []))])
  // The price report only joins the sitemap once it publishes itself (lib/research/prices.ts).
  const research = pricesLive ? [{ path: '/research/home-repair-prices', priority: 0.7, changeFrequency: 'daily' as const }] : []
  return [
    ...[...PAGES, ...research, ...localPages(records)].map(page => ({ url: `${base}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority })),
    ...guides.map(g => ({ url: `${base}/guides/${g.slug}`, lastModified: g.data.reviewed, changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: `${base}/cost`, changeFrequency: 'monthly' as const, priority: 0.7 },
    ...jobs.map(j => ({ url: `${base}/cost/${j.slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...records.map(trade => ({ url: `${base}/r/${trade.id}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...[...companies].map(number => ({ url: `${base}/check/${number}`, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ]
}
