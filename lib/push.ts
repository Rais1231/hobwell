import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import webpush from 'web-push'
import { db } from '@/lib/db'
import { pushSubscription } from '@/lib/db/schema'

// "New job" notifications on a tradesperson's phone, alongside the email. Each device opts in on the dashboard.
// The notification carries only what the email already does: the job type and the postcode district.
//
// The server posts to the address each phone gives it, so only the real browser push services are accepted.
// Anything else is refused, so the endpoint can't be used to make Hobwell's server call other addresses.

const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/]

export const pushReady = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
export const vapidPublicKey = () => process.env.VAPID_PUBLIC_KEY ?? null

let configured = false
function configure() {
  if (configured || !pushReady()) return pushReady()
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:hello@hobwell.co.uk', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!)
  configured = true
  return true
}

type Fail = { ok: false; reason: string }
const KEY = /^[A-Za-z0-9_-]{16,200}={0,2}$/

/** Checks a subscription from the browser. Only https endpoints on a known push service are accepted. */
function parseSubscription(body: unknown): { endpoint: string; p256dh: string; auth: string } | null {
  const sub = body && typeof body === 'object' ? (body as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }) : null
  if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000) return null
  let url: URL
  try {
    url = new URL(sub.endpoint)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !PUSH_HOSTS.some(re => re.test(url.hostname))) return null
  const p256dh = sub.keys?.p256dh
  const auth = sub.keys?.auth
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || !KEY.test(p256dh) || !KEY.test(auth)) return null
  return { endpoint: url.toString(), p256dh, auth }
}

/** Saves this device for the signed-in user. A device that moved to another account follows its current owner. */
export async function saveSubscription(userId: string, body: unknown): Promise<{ ok: true } | Fail> {
  const sub = parseSubscription(body)
  if (!sub) return { ok: false, reason: 'bad-subscription' }
  await db
    .insert(pushSubscription)
    .values({ userId, ...sub })
    .onConflictDoUpdate({ target: pushSubscription.endpoint, set: { userId, p256dh: sub.p256dh, auth: sub.auth } })
  return { ok: true }
}

/** Turns notifications off for this device. Only the device's own owner can remove it. */
export async function removeSubscription(userId: string, endpoint: unknown) {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return
  await db.delete(pushSubscription).where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint)))
}

export async function hasSubscription(userId: string, endpoint: unknown) {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false
  const [row] = await db.select({ id: pushSubscription.id }).from(pushSubscription).where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint))).limit(1)
  return Boolean(row)
}

export type PushMessage = { title: string; body: string; url: string; tag?: string }

/** Sends to every device these users turned on. Never throws: a failed push must not stop the email or the match. */
export async function sendPushTo(userIds: string[], message: PushMessage) {
  if (!userIds.length || !configure()) return 0
  const subs = await db.select().from(pushSubscription).where(inArray(pushSubscription.userId, userIds)).catch(() => [])
  let sent = 0
  await Promise.all(
    subs.map(async s => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), { TTL: 86_400, urgency: 'high' })
        sent++
      } catch (error) {
        // 404 and 410 mean the browser has dropped this subscription for good, so it's removed.
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) await db.delete(pushSubscription).where(eq(pushSubscription.id, s.id)).catch(() => {})
      }
    }),
  )
  return sent
}
