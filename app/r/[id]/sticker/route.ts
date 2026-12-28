import { siteOrigin } from '@/lib/check/public-report'
import { isPublicId, openTradeById } from '@/lib/open-standard'
import { tradeStickerPage } from '@/lib/pages/trade-sticker'

const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' }

/** Printable van and quote stickers for a checked business (lib/pages/trade-sticker.ts). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  const trade = isPublicId(id) ? await openTradeById(id).catch(() => null) : null
  if (!trade) return new Response('Stickers are available while a business’s Hobwell record is live.', { status: 404, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(await tradeStickerPage(trade, siteOrigin(req)), { headers: { ...headers, 'Cache-Control': 'private, max-age=300' } })
}
