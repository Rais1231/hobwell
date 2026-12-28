import { sitemapCompanyNumbers } from '@/lib/sitemap-companies'

// The company check pages' own sitemap, listed in robots.txt beside /sitemap.xml (Hobwell's own pages).
export const revalidate = 3600

const origin = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://hobwell.co.uk')

export async function GET() {
  const base = origin()
  const numbers = (await sitemapCompanyNumbers()).filter(n => /^[A-Z0-9]{8}$/.test(n))
  const urls = numbers.map(n => `<url><loc>${base}/check/${n}</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>`).join('\n')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
  })
}
