import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { confirmAccept, recordOutcome, requestAccept } from '@/lib/shared-quotes'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * The customer's side of a quote link, from the public /q/<id> page. One endpoint, so Vercel BotID can protect it:
 *   { step: 'accept', id, email }    sends a confirmation email
 *   { step: 'confirm', id, token }   the button on the page that email opens
 *   { step: 'outcome', id, token, result: 'kept' | 'problem' }
 */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  const ip = clientIp(req)
  if (await limited(`quote-customer:${ip}`, 30)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`

  if (body?.step === 'accept') {
    // Per quote too, so nobody can use one quote to fill someone's inbox.
    if (await limited(`quote-accept:${String(body.id).slice(0, 20)}`, 5, 3600)) return json({ error: 'rate-limited' }, 429)
    const result = await requestAccept(body, link)
    return result.ok ? json({ ok: true }) : json({ error: result.reason }, 400)
  }
  if (body?.step === 'confirm') {
    const result = await confirmAccept(body, link)
    return result.ok ? json({ ok: true }) : json({ error: result.reason }, 400)
  }
  if (body?.step === 'outcome') {
    const result = await recordOutcome(body)
    return result.ok ? json({ ok: true, result: result.value }) : json({ error: result.reason }, 400)
  }
  return json({ error: 'bad-request' }, 400)
}
