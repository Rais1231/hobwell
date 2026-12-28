import type { MetadataRoute } from 'next'

const origin = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://hobwell.co.uk')

export default function robots(): MetadataRoute.Robots {
  // Only the published site should appear in search results, never preview or branch deployments.
  if (process.env.VERCEL_ENV !== 'production') return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/account', '/sign-in', '/sign-up', '/forgot-password', '/reset-password'] },
    sitemap: [`${origin()}/sitemap.xml`, `${origin()}/sitemap-companies.xml`],
  }
}
