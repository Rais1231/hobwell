import { siteOrigin } from '@/lib/check/public-report'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { htmlResponse } from '@/lib/page-template'
import { recordPage } from '@/lib/pages/record'
import { clientIp, limited } from '@/lib/rate-limit'

/** A listed business's public record, built on the server so search engines and link previews can read it. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  const origin = siteOrigin(req)
  if (!isPublicId(id)) return htmlResponse(await recordPage(null, origin, id), 404, 'public, max-age=300')
  if (await limited(`record:${clientIp(req)}`, 120)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return htmlResponse(await recordPage(null, origin, id), 404, 'public, max-age=300')
  return htmlResponse(await recordPage(trade, origin, id))
}
