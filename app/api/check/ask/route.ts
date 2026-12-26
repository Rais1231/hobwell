import { botResponse, isBot } from '@/lib/bot-protection'
import { normaliseNumber } from '@/lib/check/companies-house'
import { askCount, recordAsk } from '@/lib/company-asks'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Counts a homeowner's "ask them to get checked". One per person per company per day, so the number means people. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  let raw: unknown = null
  try {
    raw = ((await req.json()) as { number?: unknown } | null)?.number ?? null
  } catch {}
  const number = typeof raw === 'string' ? normaliseNumber(raw.slice(0, 20)) : null
  if (!number) return json({ error: 'bad-request' }, 400)
  const ip = clientIp(req)
  if (await limited(`company-ask:${ip}`, 20)) return json({ error: 'rate-limited' }, 429)
  if (await limited(`company-ask:${ip}:${number}`, 1, 86_400)) return json({ ok: true, counted: false })
  return json({ ok: true, counted: await recordAsk(number) })
}

/** How many customers have asked, for the company's own landing page (/business?claim=…&asked=1). */
export async function GET(req: Request) {
  if (await limited(`company-ask-read:${clientIp(req)}`, 60)) return json({ error: 'rate-limited' }, 429)
  return json({ asks: await askCount(new URL(req.url).searchParams.get('number')) })
}
