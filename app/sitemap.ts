import type { MetadataRoute } from 'next'
import { localCompanies } from '@/lib/check/local-companies'
import { openTrades } from '@/lib/open-standard'
import { NATIONAL_SERVICES } from '@/lib/national-services'
import { CURATED_TOWNS, TOWN_TRADES, TOWNS } from '@/lib/towns'

// Rebuilt hourly so newly listed businesses appear without a deploy.
export const revalidate = 3600

const origin = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://hobwell.co.uk')

// Only pages worth finding in search, and every one of them is indexable. Utility pages (contact, help,
// privacy) are left to ordinary links, and /brief is noindex (it's a form, not content), so it isn't listed.
const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/check', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/tools', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/quote-check', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/join', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/builder-contract', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/cis-vat-calculator', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools/company-watch', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/guides', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/business', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/open', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/jobs-waiting', priority: 0.6, changeFrequency: 'daily' },
  { path: '/experiences', priority: 0.5, changeFrequency: 'monthly' },
]

// Town pages, one hub per town and one page per trade in it, plus the UK-wide professional service pages.
const TOWN_PAGES = [
  ...TOWNS.flatMap(town => [
    { path: `/${town.slug}`, priority: 0.8, changeFrequency: 'weekly' as const },
    ...TOWN_TRADES.map(trade => ({ path: `/${town.slug}/${trade.slug}`, priority: 0.7, changeFrequency: 'weekly' as const })),
  ]),
  ...NATIONAL_SERVICES.map(s => ({ path: `/${s.slug}`, priority: 0.8, changeFrequency: 'weekly' as const })),
]

// Company pages: exactly the set /check/[number] marks "index, follow" (see isIndexed there). That's the curated
// local companies in the sectors Hobwell serves, plus companies a checked, listed business on Hobwell has claimed.
// Every other company page is noindex and never listed here, so Search Console sees no conflicts.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = origin()
  const [records, curated] = await Promise.all([
    openTrades().catch(() => []),
    Promise.all(CURATED_TOWNS.map(town => localCompanies(town).catch(() => []))).then(lists => lists.flat().map(c => c.number)),
  ])
  const companies = new Set([...curated, ...records.flatMap(trade => (trade.companyNumber ? [trade.companyNumber] : []))])
  return [
    ...[...PAGES, ...TOWN_PAGES].map(page => ({ url: `${base}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority })),
    ...records.map(trade => ({ url: `${base}/r/${trade.id}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...[...companies].map(number => ({ url: `${base}/check/${number}`, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ]
}
