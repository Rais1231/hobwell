import { tradeTownPage } from '@/lib/pages/local-pages'
import { TOWN_TRADES, townBySlug } from '@/lib/towns'

// Draft of the redesigned trade-in-town pages (lib/pages/local-pages.ts). Not indexed; replaces /<trade>/<town> at launch.
export async function GET(_req: Request, { params }: { params: Promise<{ trade: string; town: string }> }) {
  const p = await params
  const trade = TOWN_TRADES.find(t => t.slug === p.trade)
  const town = townBySlug(p.town)
  if (!trade || !town) return new Response('Not found', { status: 404 })
  return new Response(await tradeTownPage(trade, town), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
