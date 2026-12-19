import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { limited } from '@/lib/rate-limit'
import { listQuotes, updateQuote } from '@/lib/shared-quotes'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** Withdraw a quote, or mark the job done (which asks the customer how it went). Only on the caller's own quotes. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-quote-update:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const { id } = await params
  let action: unknown = null
  try {
    action = ((await req.json()) as { action?: unknown })?.action
  } catch {}
  const origin = siteOrigin(req)
  const result = await updateQuote(userId, id, action, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 409)
  return json({ quotes: await listQuotes(userId) })
}
