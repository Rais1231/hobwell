import { requestConfirm } from '@/lib/agreements'
import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** One side asks to confirm an agreement; the link goes to the email they enter. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  if (await limited(`agreement-confirm:${clientIp(req)}`, 10)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email && (await limited(`agreement-email:${email}`, 5, 3600))) return json({ error: 'rate-limited' }, 429)
  const origin = siteOrigin(req)
  const result = await requestConfirm(body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 409)
  return json({ ok: true })
}
