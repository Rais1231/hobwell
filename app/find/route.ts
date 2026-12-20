import { districtOf } from '@/lib/areas-near'
import { allListed, listedIn } from '@/lib/local-data'
import { LOCATIONS, covers, isIndexable } from '@/lib/locations'
import { townTradeBySlug } from '@/lib/towns'

// The old site's search results (/find?trade=plumbers&postcode=MK9). Google still lists some of them, so each one
// redirects permanently to the most relevant real page, and the listing moves over to it:
//   1. /<trade>/<place> for the most specific place covering the postcode that search engines may index (town,
//      then county, then city), using the same rule as the pages themselves: a hidden page would lose the listing
//   2. /<trade>, the national page, when no indexable place covers it
//   3. trades without pages of their own go to the job post for their service; anything else to the homepage.

// Old trade names, and plain singulars, mapped to the trades with pages.
const TRADE_ALIASES: Record<string, string> = {
  plumber: 'plumbers',
  electrician: 'electricians',
  'heating-engineer': 'heating-engineers',
  'gas-engineers': 'heating-engineers',
  'gas-engineer': 'heating-engineers',
  'boiler-engineers': 'heating-engineers',
  heating: 'heating-engineers',
  handyman: 'handymen',
  carpenters: 'handymen',
  carpenter: 'handymen',
  joiners: 'handymen',
  gardener: 'gardeners',
  'landscape-gardeners': 'gardeners',
}

// Trades with no local pages yet: straight to a job post for that service.
const BRIEF_SERVICES: Record<string, string> = {
  builders: 'Building & extensions',
  builder: 'Building & extensions',
  roofers: 'Roofing & driveways',
  roofer: 'Roofing & driveways',
  'tree-surgeons': 'Tree removal',
  accountants: 'Accounting & tax',
  accountant: 'Accounting & tax',
}

const KIND_ORDER = { town: 0, county: 1, city: 2 } as const

async function destination(url: URL) {
  const raw = (url.searchParams.get('trade') ?? '').toLowerCase().trim().replace(/[\s_]+/g, '-')
  const slug = TRADE_ALIASES[raw] ?? raw
  const trade = slug ? townTradeBySlug(slug) : null
  if (!trade) {
    const service = BRIEF_SERVICES[raw]
    return service ? `/brief?service=${encodeURIComponent(service)}` : '/'
  }
  const district = districtOf(url.searchParams.get('postcode') ?? '')
  if (!district) return `/${trade.slug}`
  const places = LOCATIONS.filter(l => covers(l, district)).sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
  if (!places.length) return `/${trade.slug}`
  // If the listed businesses can't be read, fall back to county pages, which are always indexable.
  const all = await allListed().catch(() => null)
  const place = places.find(l => (all ? isIndexable(l, listedIn(all, l, trade.service).length) : l.kind === 'county'))
  return place ? `/${trade.slug}/${place.slug}` : `/${trade.slug}`
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  // Cached for a day: a town page becomes the target once enough businesses list there.
  return new Response(null, { status: 308, headers: { Location: await destination(url), 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } })
}
