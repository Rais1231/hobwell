import { siteOrigin } from '@/lib/check/public-report'
import { closuresPage, closuresUnavailablePage } from '@/lib/pages/research-pages'
import { closuresReport } from '@/lib/research/closures'

// Up to 36 Companies House searches on a cold cache, so allow time; the result is cached for a day here and at the edge.
export const maxDuration = 120

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  try {
    const html = await closuresPage(await closuresReport(), origin)
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800' } })
  } catch (error) {
    console.warn('[research] closures report unavailable:', error instanceof Error ? error.message : error)
    return new Response(await closuresUnavailablePage(origin), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
  }
}
