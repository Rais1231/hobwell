import { getUserId } from '@/lib/auth'
import { limited } from '@/lib/rate-limit'
import { createSignoff, listSignoffs } from '@/lib/signoffs'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** The signed-in business's own sign-off records. */
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ signoffs: await listSignoffs(userId) })
}

/** Creates a sign-off record for a finished job. Nothing is sent to anyone; the business shares the link. */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`signoff-create:${userId}`, 30, 86_400)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const result = await createSignoff(userId, body)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-a-trade-account' ? 403 : result.reason === 'rate-limited' ? 429 : 400)
  return json({ ok: true, id: result.id, path: `/sign/${result.id}`, signoffs: await listSignoffs(userId) })
}
