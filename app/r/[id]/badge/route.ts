import { isPublicId, openTradeById } from '@/lib/open-standard'
import { badgeSvg } from '@/lib/pages/record'
import { clientIp, limited } from '@/lib/rate-limit'

/** The "Checked on Hobwell" badge image. Other sites embed it, so it's cached at the edge and allowed cross-origin. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  if (!isPublicId(id)) return new Response('Not found', { status: 404 })
  if (await limited(`badge:${clientIp(req)}`, 300)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  return new Response(badgeSvg(trade), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  })
}
