import type { MetadataRoute } from 'next'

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
  { path: '/experiences', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/help', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
]

// Company pages are found through links and search; listing millions of them here would add nothing.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = origin()
  return PAGES.map(page => ({ url: `${base}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority }))
}
