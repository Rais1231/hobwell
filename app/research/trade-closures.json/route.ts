import { closuresReport } from '@/lib/research/closures'

export const maxDuration = 120

const UNAVAILABLE = () => new Response('Companies House is unavailable just now. Please try again in a few minutes.\n', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
const CACHE = 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800'

// The same figures as the page and its CSV, for anyone (or any AI assistant) that wants to cite or chart them.
export async function GET() {
  try {
    const r = await closuresReport()
    return Response.json(
      {
        title: 'Building-trade company openings, closures and insolvencies by town',
        source: 'Hobwell analysis of Companies House data',
        page: 'https://hobwell.co.uk/research/trade-closures',
        licence: 'Free to quote and republish with credit and a link to the page',
        method: 'Building-trade limited companies (SIC 41201-41202, 43110-43999) by registered office postcode district. "new" and "dissolved" cover the period; "stillTrading" and "insolvencyNow" are as of the end date.',
        from: r.from,
        to: r.to,
        towns: r.towns.map(t => ({ name: t.name, stillTrading: t.active, new: t.incorporated, dissolved: t.dissolved, insolvencyNow: t.insolvent })),
        trades: r.groups.map(g => ({ name: g.label, stillTrading: g.active, new: g.incorporated, dissolved: g.dissolved, insolvencyNow: g.insolvent })),
        totals: { stillTrading: r.totals.active, new: r.totals.incorporated, dissolved: r.totals.dissolved, insolvencyNow: r.totals.insolvent },
      },
      { headers: { 'Cache-Control': CACHE, 'Access-Control-Allow-Origin': '*' } },
    )
  } catch {
    return UNAVAILABLE()
  }
}
