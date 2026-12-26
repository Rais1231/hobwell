import { badgeFacts, badgeHeaders, badgeSvg } from '@/lib/badge'
import { pngBadge } from '@/lib/badge-png'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { clientIp, limited } from '@/lib/rate-limit'

/**
 * The badge by record ID (/r/<id>/badge), for sole traders and for embeds made before /badge/<number>.svg existed.
 * Same live facts as the company-number badge. ?format=png gives the image email apps and invoicing tools
 * (Xero, QuickBooks, Tradify) accept; ?download=1 saves it as a file.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  if (!isPublicId(id)) return new Response('Not found', { status: 404 })
  if (await limited(`badge:${clientIp(req)}`, 300)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  const search = new URL(req.url).searchParams
  const png = search.get('format') === 'png'
  const download = search.get('download') === '1'
  const facts = await badgeFacts(trade)
  const response = png ? pngBadge(facts) : new Response(badgeSvg(facts), { headers: badgeHeaders('image/svg+xml; charset=utf-8') })
  if (download) response.headers.set('Content-Disposition', `attachment; filename="hobwell-badge.${png ? 'png' : 'svg'}"`)
  return response
}
