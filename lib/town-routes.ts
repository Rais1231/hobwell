import { siteOrigin } from '@/lib/check/public-report'
import { locationBySlug } from '@/lib/locations'
import { htmlResponse } from '@/lib/page-template'
import { townHubPage, tradeIndexPage, tradeLocationPage } from '@/lib/pages/town'
import { townBySlug, townTradeBySlug } from '@/lib/towns'

// Route handlers for the local pages, so each folder under app/ is one line:
//   app/<town>/route.ts                export const GET = townHubRoute('<town>')
//   app/<trade>/route.ts               export const GET = tradeIndexRoute('<trade>')
//   app/<trade>/[location]/route.ts    export const GET = tradeLocationRoute('<trade>')
// Each town and trade has its own static folder, rather than a catch-all, so unknown top-level paths still 404.
// The old /<town>/<trade> addresses redirect permanently to /<trade>/<town> (next.config.mjs).

function known<T>(value: T | null | undefined, what: string): T {
  if (!value) throw new Error(`Unknown ${what}: add it to lib/towns.ts`)
  return value
}

export function townHubRoute(slug: string) {
  const town = known(townBySlug(slug), `town "${slug}"`)
  return async (req: Request) => htmlResponse(await townHubPage(town, siteOrigin(req)))
}

export function tradeIndexRoute(slug: string) {
  const trade = known(townTradeBySlug(slug), `trade "${slug}"`)
  return async (req: Request) => htmlResponse(await tradeIndexPage(trade, siteOrigin(req)))
}

export function tradeLocationRoute(slug: string) {
  const trade = known(townTradeBySlug(slug), `trade "${slug}"`)
  return async (req: Request, { params }: { params: Promise<{ location: string }> }) => {
    const slug = (await params).location
    const location = locationBySlug(slug)
    if (!location) return Response.redirect(new URL(`/${trade.slug}`, siteOrigin(req)), 307)
    // One address per page: /plumbers/READING goes to /plumbers/reading.
    if (slug !== location.slug) return Response.redirect(new URL(`/${trade.slug}/${location.slug}`, siteOrigin(req)), 308)
    return htmlResponse(await tradeLocationPage(location, trade, siteOrigin(req)))
  }
}
