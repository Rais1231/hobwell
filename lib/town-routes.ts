import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { townHubPage, townTradePage } from '@/lib/pages/town'
import { townBySlug, townTradeBySlug } from '@/lib/towns'

// Route handlers for one town's pages, so each town's folder under app/ is two one-line files:
//   app/<slug>/route.ts          export const GET = townHubRoute('<slug>')
//   app/<slug>/[trade]/route.ts  export const GET = townTradeRoute('<slug>')
// Each town has its own static folder, rather than one app/[town] route, so unknown top-level paths still 404.

function town(slug: string) {
  const found = townBySlug(slug)
  if (!found) throw new Error(`Unknown town "${slug}": add it to TOWNS in lib/towns.ts`)
  return found
}

export function townHubRoute(slug: string) {
  const t = town(slug)
  return async (req: Request) => htmlResponse(await townHubPage(t, siteOrigin(req)))
}

export function townTradeRoute(slug: string) {
  const t = town(slug)
  return async (req: Request, { params }: { params: Promise<{ trade: string }> }) => {
    const trade = townTradeBySlug((await params).trade)
    if (!trade) return Response.redirect(new URL(`/${t.slug}`, siteOrigin(req)), 307)
    return htmlResponse(await townTradePage(t, trade, siteOrigin(req)))
  }
}
