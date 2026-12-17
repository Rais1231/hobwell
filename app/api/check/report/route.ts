import { normaliseNumber, STATUS_LABEL } from '@/lib/check/companies-house'
import { questionsFor } from '@/lib/check/questions'
import { buildReport, overLimit } from '@/lib/check/report'
import { scan } from '@/lib/check/scan'
import { BAND } from '@/lib/check/signals'

export async function GET(req: Request) {
  const n = normaliseNumber(new URL(req.url).searchParams.get('n') ?? '')
  if (!n) return Response.json({ error: 'bad-number' }, { status: 400 })
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (overLimit(`report:${ip}`, 40)) return Response.json({ error: 'rate-limited' }, { status: 429 })

  const result = await buildReport(n)
  if (!result.ok) {
    const status = result.reason === 'not-found' ? 404 : result.reason === 'rate-limited' ? 429 : result.reason === 'not-configured' ? 503 : 502
    return Response.json({ error: result.reason, number: n }, { status })
  }

  const r = result.report
  const p = r.profile
  const office = p.registered_office_address
  const directors = r.officers.filter(o => !o.resigned_on && /director/.test(o.officer_role))
  const active = p.company_status === 'active'

  return Response.json(
    {
      number: n,
      name: p.company_name,
      status: p.company_status ? STATUS_LABEL[p.company_status] ?? p.company_status.replace(/-/g, ' ') : 'Unknown',
      active,
      band: r.band,
      label: BAND[r.band].label,
      summary: BAND[r.band].summary,
      signals: r.signals,
      scan: scan(r),
      questions: active ? questionsFor(r.signals) : [],
      sheet: {
        incorporated: p.date_of_creation ?? null,
        office: [office?.premises, office?.address_line_1, office?.locality, office?.postal_code].filter(Boolean).join(', ') || null,
        nextAccountsDue: p.accounts?.next_due ?? null,
        nextStatementDue: p.confirmation_statement?.next_due ?? null,
        directors: directors.length,
      },
      record: r.record,
      payment: r.payment,
      statement: r.statement,
      officialUrl: r.officialUrl,
      checkedAt: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } },
  )
}
