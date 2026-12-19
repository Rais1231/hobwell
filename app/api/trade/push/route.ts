import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { hasSubscription, pushReady, removeSubscription, saveSubscription, vapidPublicKey } from '@/lib/push'
import { limited } from '@/lib/rate-limit'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function tradeUser(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return { error: json({ error: 'not-a-trade-account' }, 403) }
  return { userId }
}

async function readBody(req: Request) {
  try {
    const body = (await req.json()) as unknown
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** The public key the browser needs to subscribe, and whether this device (?endpoint=) is already on. */
export async function GET(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  const endpoint = new URL(req.url).searchParams.get('endpoint')
  return json({ ready: pushReady(), publicKey: vapidPublicKey(), on: endpoint ? await hasSubscription(who.userId, endpoint) : false })
}

/** Turns "new job" notifications on for this device. */
export async function POST(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  if (await limited(`push-subscribe:${who.userId}`, 20)) return json({ error: 'rate-limited' }, 429)
  if (!pushReady()) return json({ error: 'not-configured' }, 503)
  const result = await saveSubscription(who.userId, (await readBody(req)).subscription)
  return result.ok ? json({ on: true }) : json({ error: result.reason }, 400)
}

/** Turns them off for this device. */
export async function DELETE(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  await removeSubscription(who.userId, (await readBody(req)).endpoint)
  return json({ on: false })
}
