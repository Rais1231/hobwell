import { botResponse, isBot } from '@/lib/bot-protection'
import { DISTRICT, normaliseDistrict, parseReport, reporterCode, saveReport, warningsFor } from '@/lib/doorstep'
import { clientIp, limited } from '@/lib/rate-limit'

// The doorstep scam radar (lib/doorstep.ts). GET: live warnings for up to 10 districts, totals only.
// POST: an anonymous report. Bot-checked and rate-limited; the IP is only turned into a one-way code.
const json = (body: unknown, status = 200, cache = 'no-store') => Response.json(body, { status, headers: { 'Cache-Control': cache } })

export async function GET(req: Request) {
  const districts = [...new Set((new URL(req.url).searchParams.get('districts') ?? '').split(',').map(normaliseDistrict).filter(d => DISTRICT.test(d)))].slice(0, 10)
  if (!districts.length) return json({ error: 'bad-district' }, 400)
  if (await limited(`doorstep-read:${clientIp(req)}`, 120)) return json({ error: 'rate-limited' }, 429)
  return json({ warnings: await warningsFor(districts) }, 200, 'public, max-age=300, s-maxage=600')
}

export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  const ip = clientIp(req)
  if (await limited(`doorstep-report:${ip}`, 3, 86_400)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const report = parseReport(body)
  if (!report.ok) return json({ error: report.reason }, 400)
  // Without the secret there's no way to tell people apart, so reports aren't taken rather than counted wrongly.
  const reporter = reporterCode(ip)
  if (!reporter) return json({ error: 'not-configured' }, 503)
  if (await limited(`doorstep-report:${ip}:${report.value.district}`, 1, 86_400)) return json({ error: 'already-reported' }, 429)
  await saveReport(report.value, reporter)
  return json({ ok: true, warnings: await warningsFor([report.value.district]) })
}
