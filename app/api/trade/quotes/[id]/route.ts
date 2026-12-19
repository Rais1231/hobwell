import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { setVisit } from '@/lib/neighbour-links'
import { limited } from '@/lib/rate-limit'
import { listQuotes, updateQuote } from '@/lib/shared-quotes'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/**
 * Actions on the caller's own quotes only: withdraw, mark the job done (which asks the customer how it went),
 * or set the visit day and neighbour offer (which sends the customer their neighbour link the first time).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-quote-update:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const { id } = await params
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  const result = body.action === 'visit' ? await setVisit(userId, id, body, link) : await updateQuote(userId, id, body.action, link)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : result.reason.startsWith('bad-') ? 400 : 409)
  return json({ quotes: await listQuotes(userId) })
}
