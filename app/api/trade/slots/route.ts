import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { limited } from '@/lib/rate-limit'
import { createSlot, listSlots } from '@/lib/slots'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ slots: await listSlots(userId) })
}

/** The caller's own free slot: saves it and tells homeowners with a matching open brief. */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-slot-create:${userId}`, 6, 86_400)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const result = await createSlot(userId, body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason.startsWith('bad-') ? 400 : 409)
  return json({ told: result.value.told, slots: await listSlots(userId) })
}
