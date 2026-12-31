import { siteOrigin } from '@/lib/check/public-report'
import { locationBySlug } from '@/lib/locations'
import { htmlResponse } from '@/lib/page-template'
import { townPage, tradeHubPage, tradePlacePage } from '@/lib/pages/local-pages'
import { townBySlug, townTradeBySlug } from '@/lib/towns'

// Route handlers for the local pages, so each folder under app/ is one line:
//   app/<town>/route.ts                export const GET = townHubRoute('<town>')
//   app/<trade>/route.ts               export const GET = tradeIndexRoute('<trade>')
//   app/<trade>/[location]/route.ts    export const GET = tradeLocationRoute('<trade>')
// Each town and trade has its own static folder, rather than a catch-all, so unknown top-level paths still 404.
// The old /<town>/<trade> addresses redirect permanently to /<trade>/<town> (next.config.mjs).
// Pages on the new design (lib/pages/local-pages.ts) since 31 Dec 2026. Rollback: point these back at the old
// townHubPage, tradeIndexPage and tradeLocationPage in lib/pages/town.ts, still in place.

function known<T>(value: T | null | undefined, what: string): T {
  if (!value) throw new Error(`Unknown ${what}: add it to lib/towns.ts`)
  return value
}

export function townHubRoute(slug: string) {
  const town = known(townBySlug(slug), `town "${slug}"`)
  return async () => htmlResponse(await townPage(town))
}

export function tradeIndexRoute(slug: string) {
  const trade = known(townTradeBySlug(slug), `trade "${slug}"`)
  return async () => htmlResponse(await tradeHubPage(trade))
}

export function tradeLocationRoute(slug: string) {
  const trade = known(townTradeBySlug(slug), `trade "${slug}"`)
  return async (req: Request, { params }: { params: Promise<{ location: string }> }) => {
    const slug = (await params).location
    const location = locationBySlug(slug)
    if (!location) return Response.redirect(new URL(`/${trade.slug}`, siteOrigin(req)), 307)
    // One address per page: /plumbers/READING goes to /plumbers/reading.
    if (slug !== location.slug) return Response.redirect(new URL(`/${trade.slug}/${location.slug}`, siteOrigin(req)), 308)
    return htmlResponse(await tradePlacePage(location, trade))
  }
}
