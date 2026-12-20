import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { askToQuote } from '@/lib/slots'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** "Ask them to quote" from the homeowner's private slot link. The token is the permission. */
export async function POST(req: Request) {
  if (await limited(`slot-ask:${clientIp(req)}`, 20)) return json({ error: 'rate-limited' }, 429)
  let token = ''
  try {
    const body = (await req.json()) as { token?: unknown }
    token = typeof body?.token === 'string' ? body.token : ''
  } catch {}
  const origin = siteOrigin(req)
  const result = await askToQuote(token, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 409)
  return json({ ok: true })
}
