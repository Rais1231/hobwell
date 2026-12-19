import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { parseAlert, requestAlert } from '@/lib/recruitment'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Job alert sign-up. Sends a confirmation email; nothing else is ever sent until it's confirmed. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  const ip = clientIp(req)
  if (await limited(`job-alert:${ip}`, 10)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const input = parseAlert(body)
  if (!input) return json({ error: 'bad-request' }, 400)
  // Per address too, so nobody can fill someone's inbox with confirmation emails.
  if (await limited(`job-alert-email:${input.email}`, 3, 3600)) return json({ ok: true })
  const origin = siteOrigin(req)
  await requestAlert(input, path => `${origin}${path}`)
  return json({ ok: true })
}
