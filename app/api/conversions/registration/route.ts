import { eq } from 'drizzle-orm'
import { after } from 'next/server'
import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { sendRegistration, validEventId } from '@/lib/meta-capi'
import { limited } from '@/lib/rate-limit'

// The server copy of a homeowner's CompleteRegistration (trade accounts send theirs from /api/trade/account).
// Only for the signed-in account itself, only within 15 minutes of it being created, and only with advertising
// consent (checked in lib/meta-capi.ts), so it can't be replayed to inflate sign-ups.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const FRESH_MS = 15 * 60_000

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const eventId = body.conversionId
  if (!validEventId(eventId)) return json({ error: 'bad-id' }, 400)
  // Once per account: a repeat is quietly ignored, so the browser never needs to know.
  if (await limited(`registration-conversion:${userId}`, 1, 86_400)) return json({ ok: true })
  const [account] = await db.select({ createdAt: user.createdAt }).from(user).where(eq(user.id, userId)).limit(1)
  if (!account || Date.now() - account.createdAt.getTime() > FRESH_MS) return json({ ok: true })
  const origin = siteOrigin(req)
  after(() => sendRegistration(req, origin, eventId, 'Homeowner account'))
  return json({ ok: true })
}
