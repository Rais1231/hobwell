import { survivalReport } from '@/lib/research/survival'

export const maxDuration = 120

const UNAVAILABLE = () => new Response('Companies House is unavailable just now. Please try again in a few minutes.\n', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
const CACHE = 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800'

// The same figures as the page and its CSV, for anyone (or any AI assistant) that wants to cite or chart them.
export async function GET() {
  try {
    const r = await survivalReport()
    const share = (t: { formed: number; closedWithin2: number }) => (t.formed ? Math.round((t.closedWithin2 / t.formed) * 1000) / 10 : null)
    return Response.json(
      {
        title: 'New building-trade company survival by town',
        source: 'Hobwell analysis of Companies House data',
        page: 'https://hobwell.co.uk/research/new-company-survival',
        licence: 'Free to quote and republish with credit and a link to the page',
        method: 'Building-trade limited companies (SIC 41201-41202, 43110-43999) by registered office postcode district. closedWithin2Years = dissolved within 730 days of incorporation. Most dissolutions are voluntary; insolvency is counted separately.',
        incorporatedFrom: r.from,
        incorporatedTo: r.to,
        generated: r.generatedAt,
        towns: r.towns.map(t => ({ name: t.name, formed: t.formed, closedWithin2Years: t.closedWithin2, shareClosedWithin2YearsPct: share(t), stillActive: t.stillActive, insolvencyNow: t.insolventNow })),
        totals: { formed: r.totals.formed, closedWithin2Years: r.totals.closedWithin2, shareClosedWithin2YearsPct: share(r.totals), stillActive: r.totals.stillActive, insolvencyNow: r.totals.insolventNow },
      },
      { headers: { 'Cache-Control': CACHE, 'Access-Control-Allow-Origin': '*' } },
    )
  } catch {
    return UNAVAILABLE()
  }
}
