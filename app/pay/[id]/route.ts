import { siteOrigin } from '@/lib/check/public-report'
import { countDaily } from '@/lib/daily-count'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { htmlResponse } from '@/lib/page-template'
import { payPage } from '@/lib/pages/pay'
import { pageLimited } from '@/lib/verified-crawler'

/** The deposit link a checked business sends with its bank details (lib/pages/pay.ts). Never cached: it's live. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  const origin = siteOrigin(req)
  if (!isPublicId(id)) return htmlResponse(await payPage(null, origin, id), 404, 'private, no-store')
  if (await pageLimited(req, 'pay', 120)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = await openTradeById(id)
  if (!trade) return htmlResponse(await payPage(null, origin, id), 404, 'private, no-store')
  await countDaily('pay:view').catch(() => {})
  return htmlResponse(await payPage(trade, origin, id), 200, 'private, no-store')
}
