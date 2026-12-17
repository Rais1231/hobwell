import { normaliseNumber } from '@/lib/check/companies-house'
import { publicReport } from '@/lib/check/public-report'
import { buildReport, overLimit } from '@/lib/check/report'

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

  return Response.json(publicReport(n, result.report), { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } })
}
