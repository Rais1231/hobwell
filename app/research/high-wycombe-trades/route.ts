import { siteOrigin } from '@/lib/check/public-report'
import { closuresUnavailablePage, localTradesPage } from '@/lib/pages/research-pages'
import { localTradesReport } from '@/lib/research/local-trades'

// 16 Companies House searches and up to 30 profile lookups on a cold cache; cached for a day here and at the edge.
export const maxDuration = 120

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  try {
    const html = await localTradesPage(await localTradesReport(), origin)
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800' } })
  } catch (error) {
    console.warn('[research] local trades report unavailable:', error instanceof Error ? error.message : error)
    return new Response(await closuresUnavailablePage(origin, 'high-wycombe-trades', 'High Wycombe trades'), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
  }
}
