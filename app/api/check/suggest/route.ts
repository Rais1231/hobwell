import { botResponse, isBot } from '@/lib/bot-protection'
import { searchCompanies, STATUS_LABEL } from '@/lib/check/companies-house'
import { clientIp, limited } from '@/lib/rate-limit'

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 80)
  if (q.length < 2) return Response.json({ items: [] })
  if (await isBot()) return botResponse()
  if (await limited(`suggest:${clientIp(req)}`, 200)) return Response.json({ error: 'rate-limited', items: [] }, { status: 429 })

  const r = await searchCompanies(q)
  if (!r.ok) return Response.json({ error: r.reason, items: [] }, { status: r.reason === 'not-configured' ? 503 : 502 })

  const items = r.data.slice(0, 8).map(h => ({
    number: h.company_number,
    name: h.title,
    status: h.company_status ? STATUS_LABEL[h.company_status] ?? h.company_status : null,
    active: !h.company_status || h.company_status === 'active',
    since: h.date_of_creation?.slice(0, 4) ?? null,
    place: h.address_snippet?.split(',').slice(-2, -1)[0]?.trim() ?? null,
  }))
  return Response.json({ items }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' } })
}
