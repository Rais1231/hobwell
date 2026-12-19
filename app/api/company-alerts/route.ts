import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { parseCompanyAlert, requestCompanyAlert } from '@/lib/company-alerts'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Company status alert sign-up. Sends a confirmation email; nothing else is sent until it's confirmed. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  if (await limited(`company-alert:${clientIp(req)}`, 10)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const input = parseCompanyAlert(body)
  if (!input) return json({ error: 'bad-request' }, 400)
  // Per address too, so nobody can fill someone's inbox with confirmation emails.
  if (await limited(`company-alert-email:${input.email}`, 5, 3600)) return json({ error: 'rate-limited' }, 429)
  const origin = siteOrigin(req)
  const result = await requestCompanyAlert(input, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 409)
  return json({ ok: true, name: result.name })
}
