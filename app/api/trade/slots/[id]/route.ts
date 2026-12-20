import { getUserId } from '@/lib/auth'
import { limited } from '@/lib/rate-limit'
import { listSlots, withdrawSlot } from '@/lib/slots'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** Withdraws one of the caller's own slots. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-slot-update:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id < 1) return json({ error: 'not-found' }, 404)
  const result = await withdrawSlot(userId, id)
  if (!result.ok) return json({ error: result.reason }, 404)
  return json({ slots: await listSlots(userId) })
}
