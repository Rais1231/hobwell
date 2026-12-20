import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { updateInvoice } from '@/lib/invoices'
import { limited } from '@/lib/rate-limit'
import { listQuotes } from '@/lib/shared-quotes'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** On the caller's own invoices only: mark paid (emails the customer a receipt) or cancel. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-invoice-update:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const { id } = await params
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const result = await updateInvoice(userId, id, body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : result.reason.startsWith('bad-') ? 400 : 409)
  return json({ quotes: await listQuotes(userId) })
}
