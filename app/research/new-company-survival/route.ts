import { siteOrigin } from '@/lib/check/public-report'
import { closuresUnavailablePage, survivalPage } from '@/lib/pages/research-pages'
import { survivalReport } from '@/lib/research/survival'

// Up to 9 Companies House searches on a cold cache; cached for a day here and at the edge.
export const maxDuration = 120

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  try {
    const html = await survivalPage(await survivalReport(), origin)
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800' } })
  } catch (error) {
    console.warn('[research] survival report unavailable:', error instanceof Error ? error.message : error)
    return new Response(await closuresUnavailablePage(origin, 'new-company-survival', 'New company survival'), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
  }
}
