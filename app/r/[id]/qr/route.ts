import { siteOrigin } from '@/lib/check/public-report'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { qrSvg, recordUrl } from '@/lib/pages/record'
import { qrPng } from '@/lib/qr-png'
import { clientIp, limited } from '@/lib/rate-limit'

/**
 * A QR code for the record, for vans and invoices. SVG by default (crisp at any size, for printers and
 * sign-writers); ?format=png for invoicing tools that only take images. Add ?download=1 to save it as a file.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  if (!isPublicId(id)) return new Response('Not found', { status: 404 })
  if (await limited(`qr:${clientIp(req)}`, 120)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  const search = new URL(req.url).searchParams
  const download = search.get('download') === '1'
  const svg = await qrSvg(recordUrl(siteOrigin(req), trade.id))
  if (search.get('format') === 'png') return qrPng(svg, download)
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
      'Content-Security-Policy': "default-src 'none'",
      ...(download ? { 'Content-Disposition': 'attachment; filename="hobwell-record-qr.svg"' } : {}),
    },
  })
}
