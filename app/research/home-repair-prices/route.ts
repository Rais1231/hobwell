import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { isStaff } from '@/lib/matching'
import { notFoundPage, pricesPage } from '@/lib/pages/research-pages'
import { pricesReport } from '@/lib/research/prices'

const html = (body: string, status: number, cache: string) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache } })

// Publishes itself once the data can carry it (lib/research/prices.ts). Until then: 404 for the public, and a
// labelled preview for staff so they can watch it fill in.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const report = await pricesReport().catch(() => null)
  if (report?.ready) return html(await pricesPage(report, origin, { preview: false }), 200, 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400')

  const userId = await getUserId(req).catch(() => null)
  if (report && userId && (await isStaff(userId))) return html(await pricesPage(report, origin, { preview: true }), 200, 'private, no-store')
  return html(await notFoundPage(origin), 404, 'public, max-age=300, s-maxage=3600')
}
