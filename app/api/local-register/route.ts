import { createHash } from 'node:crypto'
import { localCompanies } from '@/lib/check/local-companies'
import { sicForTrade } from '@/lib/check/local-links'
import { niceName } from '@/lib/check/public-report'
import { TOWN_TRADES, townBySlug } from '@/lib/towns'

// Real local companies for the homepage, from the public register: how many trade companies are registered around
// a town (?town=high-wycombe, marlow or beaconsfield) for each trade homeowners hire, and six of them. The six are a shuffle that changes once a day (the
// same for everyone that day), one per trade before any trade repeats, so nobody is singled out or ranked.
// Same set as the indexed company pages and the town trade pages: active, trading 2+ years (lib/check/local-companies).

const SAMPLE = 6
// The towns the homepage section offers, first is the default. Each is one cached Companies House search.
const TOWNS = ['high-wycombe', 'marlow', 'beaconsfield'] as const

export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams.get('town') ?? TOWNS[0]
  const slug = TOWNS.find(t => t === asked)
  const town = slug ? townBySlug(slug) : null
  if (!town) return Response.json({ error: 'unknown-town' }, { status: 404 })
  const companies = await localCompanies(town).catch(() => [])

  const trades = TOWN_TRADES.map(trade => {
    const codes = new Set(sicForTrade(trade.slug))
    return { trade, members: companies.filter(c => c.sic.some(code => codes.has(code))) }
  })
  const counted = new Set(trades.flatMap(t => t.members.map(c => c.number)))
  if (!counted.size) return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })

  // Some trades share a register code (plumbers and heating engineers both use 43220), so a company is labelled with
  // every trade it's registered for rather than whichever trade happened to pick it.
  const labels = new Map<string, string[]>()
  for (const { trade, members } of trades) for (const c of members) labels.set(c.number, [...(labels.get(c.number) ?? []), trade.singular])

  const day = new Date().toISOString().slice(0, 10)
  const rank = (number: string) => createHash('sha256').update(`${day}:${number}`).digest('hex')
  const queues = trades.map(t => ({ trade: t.trade, queue: [...t.members].sort((a, b) => rank(a.number).localeCompare(rank(b.number))) }))
  const picked = new Map<string, { number: string; name: string; since: string | null; trade: string }>()
  for (let round = 0; picked.size < SAMPLE && queues.some(q => q.queue.length > round); round++) {
    for (const { queue } of queues) {
      const company = queue[round]
      if (!company || picked.has(company.number) || picked.size >= SAMPLE) continue
      picked.set(company.number, { number: company.number, name: niceName(company.name), since: company.incorporated?.slice(0, 4) ?? null, trade: (labels.get(company.number) ?? []).join(' & ') })
    }
  }

  return Response.json(
    {
      town: town.name,
      total: counted.size,
      trades: trades.filter(t => t.members.length).map(t => ({ label: t.trade.plural, count: t.members.length, href: `/${t.trade.slug}/${town.slug}` })),
      sample: [...picked.values()],
    },
    { headers: { 'Cache-Control': 'public, max-age=900, s-maxage=3600, stale-while-revalidate=86400' } },
  )
}
