import { addPrice, parsePrice, reporterCode } from '@/lib/price-index'
import { clientIp, limited } from '@/lib/rate-limit'

// Opt-in: a homeowner adds the price they were quoted to the Hobwell Price Index (lib/price-index.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (await limited(`price-index:${ip}`, 10, 86_400)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const input = await parsePrice(body)
  if (!input.ok) return json({ error: input.reason }, 400)
  // Without the secret there's no way to count each person once, so nothing is added rather than counted wrongly.
  const reporter = reporterCode(ip)
  if (!reporter) return json({ error: 'not-configured' }, 503)
  await addPrice(input.value, reporter)
  return json({ ok: true })
}
