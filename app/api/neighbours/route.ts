import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { requestVisit } from '@/lib/neighbour-links'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** A neighbour asking for a same-day visit from the /n/<token> page. Bot-protected and rate-limited. */
export async function POST(req: Request) {
  if (await isBot()) return botResponse()
  if (await limited(`neighbour:${clientIp(req)}`, 10)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  // Per link too, so one shared link can't be used to flood a business with requests.
  if (await limited(`neighbour-link:${String(body?.token ?? '').slice(0, 64)}`, 20, 86_400)) return json({ error: 'rate-limited' }, 429)
  const origin = siteOrigin(req)
  const result = await requestVisit(body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 400)
  return json({ ok: true })
}
