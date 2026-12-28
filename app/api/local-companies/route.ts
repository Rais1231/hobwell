import { localTradesReport } from '@/lib/research/local-trades'

// Three real, long-established local trade companies for the homepage: active, filings up to date and no insolvency
// history (lib/research/local-trades.ts). They rotate daily, and none of them is shown as checked: Hobwell only
// checks ID and insurance once a business claims its page. The report is shared with /research and cached a day.
export async function GET() {
  try {
    const report = await localTradesReport()
    const pool = report.longest
    const day = Math.floor(Date.now() / 86_400_000)
    const picks = pool.length ? [0, 1, 2].map(i => pool[(day * 3 + i) % pool.length]).filter((c, i, all) => all.findIndex(x => x.number === c.number) === i) : []
    return Response.json(
      { companies: picks.map(c => ({ number: c.number, name: c.name, trade: c.trade, town: c.town, since: c.since.slice(0, 4) })) },
      { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400' } },
    )
  } catch {
    return Response.json({ companies: [] }, { headers: { 'Cache-Control': 'public, max-age=300' } })
  }
}
