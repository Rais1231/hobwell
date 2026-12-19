import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { townTradePage } from '@/lib/pages/town'
import { townBySlug, townTradeBySlug } from '@/lib/towns'

const town = townBySlug('high-wycombe')!

export async function GET(req: Request, { params }: { params: Promise<{ trade: string }> }) {
  const trade = townTradeBySlug((await params).trade)
  if (!trade) return Response.redirect(new URL(`/${town.slug}`, siteOrigin(req)), 307)
  return htmlResponse(await townTradePage(town, trade, siteOrigin(req)))
}
