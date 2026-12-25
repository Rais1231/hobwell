import { getUserId } from '@/lib/auth'
import { markDetailsReceived, markDone, promiseOrders } from '@/lib/google-promise'
import { isStaff } from '@/lib/matching'

// Staff only: Google Business Profile setup orders, starting their 3-day clock and marking them done (lib/google-promise.ts).
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return null
}

export async function GET(req: Request) {
  return (await staff(req)) ?? json(await promiseOrders())
}

export async function POST(req: Request) {
  const denied = await staff(req)
  if (denied) return denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const ok = body.action === 'received' ? await markDetailsReceived(body.ref) : body.action === 'done' ? await markDone(body.ref) : false
  return ok ? json(await promiseOrders()) : json({ error: 'not-allowed' }, 409)
}
