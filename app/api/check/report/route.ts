import { botResponse, isBot } from '@/lib/bot-protection'
import { normaliseNumber } from '@/lib/check/companies-house'
import { publicReport, withRecord } from '@/lib/check/public-report'
import { buildReport } from '@/lib/check/report'
import { clientIp, limited } from '@/lib/rate-limit'

export async function GET(req: Request) {
  const n = normaliseNumber(new URL(req.url).searchParams.get('n') ?? '')
  if (!n) return Response.json({ error: 'bad-number' }, { status: 400 })
  if (await isBot()) return botResponse()
  if (await limited(`report:${clientIp(req)}`, 40)) return Response.json({ error: 'rate-limited' }, { status: 429 })

  const result = await buildReport(n)
  if (!result.ok) {
    const status = result.reason === 'not-found' ? 404 : result.reason === 'rate-limited' ? 429 : result.reason === 'not-configured' ? 503 : 502
    return Response.json({ error: result.reason, number: n }, { status })
  }

  return Response.json(await withRecord(publicReport(n, result.report)), { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } })
}
