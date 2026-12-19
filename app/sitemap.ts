import type { MetadataRoute } from 'next'
import { openTrades } from '@/lib/open-standard'
import { TOWN_TRADES, TOWNS } from '@/lib/towns'

// Rebuilt hourly so newly listed businesses appear without a deploy.
export const revalidate = 3600

const origin = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://hobwell.co.uk')

const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/check', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/tools', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/brief', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/guides', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/business', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/open', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/jobs-waiting', priority: 0.6, changeFrequency: 'daily' },
  { path: '/experiences', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/help', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
]

// Town pages, one hub per town and one page per trade in it.
const TOWN_PAGES = TOWNS.flatMap(town => [
  { path: `/${town.slug}`, priority: 0.8, changeFrequency: 'weekly' as const },
  ...TOWN_TRADES.map(trade => ({ path: `/${town.slug}/${trade.slug}`, priority: 0.7, changeFrequency: 'weekly' as const })),
])

// Company pages are found through links and search; listing millions of them here would add nothing.
// Business record pages are listed, since each is opted in and worth finding by name.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = origin()
  const records = await openTrades().catch(() => [])
  return [
    ...[...PAGES, ...TOWN_PAGES].map(page => ({ url: `${base}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority })),
    ...records.map(trade => ({ url: `${base}/r/${trade.id}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
  ]
}
