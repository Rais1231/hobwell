import { badgeFacts, badgeHeaders, badgeSvg } from '@/lib/badge'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { clientIp, limited } from '@/lib/rate-limit'

/**
 * The badge by record ID (/r/<id>/badge), for sole traders and for embeds made before /badge/<number>.svg existed.
 * Same live facts as the company-number badge.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  if (!isPublicId(id)) return new Response('Not found', { status: 404 })
  if (await limited(`badge:${clientIp(req)}`, 300)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  return new Response(badgeSvg(await badgeFacts(trade)), { headers: badgeHeaders('image/svg+xml; charset=utf-8') })
}
