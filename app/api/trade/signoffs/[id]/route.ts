import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { limited } from '@/lib/rate-limit'
import { listSignoffs, updateSignoff } from '@/lib/signoffs'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** Withdraw, mark finished, mark put right, or save a private note about the customer. Only on the caller's own records. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`signoff-update:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const { id } = await params
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const origin = siteOrigin(req)
  const result = await updateSignoff(userId, id, body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 409)
  return json({ signoffs: await listSignoffs(userId) })
}
