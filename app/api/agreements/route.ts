import { createAgreement } from '@/lib/agreements'
import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Logs a home work agreement on Hobwell and emails its maker a link to confirm it. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  if (await limited(`agreement:${clientIp(req)}`, 10)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email && (await limited(`agreement-email:${email}`, 5, 3600))) return json({ error: 'rate-limited' }, 429)
  const origin = siteOrigin(req)
  const result = await createAgreement(body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, 400)
  return json({ ok: true, id: result.id, path: `/a/${result.id}` })
}
