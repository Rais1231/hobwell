import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { createInvoice, lastBusinessDetails } from '@/lib/invoices'
import { limited } from '@/lib/rate-limit'
import { listQuotes } from '@/lib/shared-quotes'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** The business's details from its last invoice, to pre-fill the next one. */
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ last: await lastBusinessDetails(userId) })
}

/** Invoices one of the caller's own accepted quotes and emails it to that quote's customer. */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-invoice-create:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const result = await createInvoice(userId, body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : result.reason.startsWith('bad-') ? 400 : 409)
  return json({ id: result.value.id, quotes: await listQuotes(userId) })
}
