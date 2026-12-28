import { markStage, requestStageLink } from '@/lib/agreements'
import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

const read = async (req: Request) => {
  try {
    const parsed = (await req.json()) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/**
 * Payment stages on an agreed job (lib/agreements.ts).
 * POST { token, stage }: one tick, from the link in that side's inbox.
 * POST { id, role, email }: email that side a fresh link to tick stages.
 */
export async function POST(req: Request) {
  if (await limited(`agreement-stage:${clientIp(req)}`, 20)) return json({ error: 'rate-limited' }, 429)
  const body = await read(req)
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  if (typeof body?.token === 'string') {
    const result = await markStage(body, link)
    return result.ok ? json({ ok: true }) : json({ error: result.reason }, result.reason === 'expired' ? 410 : 409)
  }
  if (await isBot()) return botResponse()
  const result = await requestStageLink(body, link)
  return result.ok ? json({ ok: true }) : json({ error: result.reason }, 400)
}
