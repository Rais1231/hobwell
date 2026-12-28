import { eq } from 'drizzle-orm'
import { after } from 'next/server'
import { getUserId } from '@/lib/auth'
import { sendRegistration, validEventId } from '@/lib/meta-capi'
import { creditBalance } from '@/lib/fee-credits'
import { liveMode } from '@/lib/match-fees'
import { passedOnCount, referrerFor } from '@/lib/pass-on'
import { profileSlugFor } from '@/lib/profile-slug'
import { notifyStaffSignup } from '@/lib/recruitment'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { siteOrigin } from '@/lib/check/public-report'
import { openTradeById, publicIdFor } from '@/lib/open-standard'
import { limited } from '@/lib/rate-limit'
import { parseSignupSource } from '@/lib/signup-source'
import { TRADES } from '@/lib/trades'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })
const MAX_PAUSE_DAYS = 60

function view(row: typeof tradeAccount.$inferSelect) {
  const paused = row.pausedUntil && row.pausedUntil.getTime() > Date.now() ? row.pausedUntil.toISOString() : null
  return { trade: true, businessName: row.businessName, tradeType: row.trade, areas: row.areas, autoCalls: row.autoCalls, autoQuotes: row.autoQuotes, autoGaps: row.autoGaps, openDirectory: row.openDirectory, phoneLookup: row.phoneLookup, pausedUntil: paused }
}

async function readBody(req: Request) {
  try {
    const body = (await req.json()) as unknown
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  const [row] = await db.select().from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!row) return json({ trade: false })
  // The public record page and badge only work while the business is listed: opted in, with ID and insurance checked.
  const id = publicIdFor(userId)
  const trade = row.openDirectory ? await openTradeById(id) : null
  const origin = siteOrigin(req)
  // Limited companies get the badge by company number, with a PNG for email signatures. Sole traders keep /r/<id>/badge.
  const badge = trade?.companyNumber ? { svg: `${origin}/badge/${trade.companyNumber}.svg`, png: `${origin}/badge/${trade.companyNumber}.png` } : { svg: `${origin}/r/${id}/badge`, png: null }
  // The "Pass this job on" link uses the same public ID; the count is all the business ever sees of those jobs.
  // Listed businesses get the readable /p/ address to share; it's fixed once given out (lib/profile-slug.ts).
  const slug = trade ? await profileSlugFor(userId).catch(() => null) : null
  return json({ ...view(row), record: { id, url: slug ? `${origin}/p/${slug}` : `${origin}/r/${id}`, listed: Boolean(trade), badge }, passOn: { url: `${origin}/pass/${id}`, active: Boolean(await referrerFor(id).catch(() => null)), passedOn: await passedOnCount(userId), creditPence: await creditBalance(userId, liveMode()) } })
}

/** Turns the signed-in account into a trade account. Safe to call twice; the first details are kept. */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-create:${userId}`, 10)) return json({ error: 'rate-limited' }, 429)

  const body = await readBody(req)
  const businessName = typeof body?.businessName === 'string' ? body.businessName.trim().replace(/\s+/g, ' ') : ''
  const trade = typeof body?.tradeType === 'string' ? body.tradeType : ''
  if (businessName.length < 2 || businessName.length > 100) return json({ error: 'bad-business-name' }, 400)
  if (!(TRADES as readonly string[]).includes(trade)) return json({ error: 'bad-trade' }, 400)

  // The ad that brought this visit, if any. Saved only with a new account, so it can't be changed afterwards.
  const signupSource = parseSignupSource(body?.source)
  const created = await db.insert(tradeAccount).values({ userId, businessName, trade, signupSource, publicId: publicIdFor(userId) }).onConflictDoNothing().returning({ userId: tradeAccount.userId })
  const [row] = await db.select().from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  // Only a genuinely new trade account counts as a registration, so repeating this call can't inflate it.
  const eventId = body?.conversionId
  if (created.length && validEventId(eventId)) {
    const origin = siteOrigin(req)
    after(() => sendRegistration(req, origin, eventId))
  }
  // Tell the Hobwell team straight away, so the new business's checks can start while it's keen.
  if (created.length) {
    const origin = siteOrigin(req)
    after(() => notifyStaffSignup(userId, path => `${origin}${path}`))
  }
  return json(view(row))
}

/** Saves the dashboard switches. Only these fields can change here. */
export async function PATCH(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-settings:${userId}`, 120)) return json({ error: 'rate-limited' }, 429)

  const body = await readBody(req)
  if (!body) return json({ error: 'bad-request' }, 400)
  const changes: Partial<typeof tradeAccount.$inferInsert> = {}
  for (const [field, column] of [['autoCalls', 'autoCalls'], ['autoQuotes', 'autoQuotes'], ['autoGaps', 'autoGaps'], ['openDirectory', 'openDirectory'], ['phoneLookup', 'phoneLookup']] as const) {
    if (field in body) {
      if (typeof body[field] !== 'boolean') return json({ error: `bad-${field}` }, 400)
      changes[column] = body[field] as boolean
    }
  }
  if ('pausedUntil' in body) {
    const value = body.pausedUntil
    if (value === null) changes.pausedUntil = null
    else {
      const until = typeof value === 'string' ? new Date(value) : null
      const limit = Date.now() + MAX_PAUSE_DAYS * 86_400_000
      if (!until || Number.isNaN(until.getTime()) || until.getTime() <= Date.now() || until.getTime() > limit) return json({ error: 'bad-pausedUntil' }, 400)
      changes.pausedUntil = until
    }
  }
  if (!Object.keys(changes).length) return json({ error: 'nothing-to-change' }, 400)

  const [row] = await db
    .update(tradeAccount)
    .set({ ...changes, updatedAt: new Date() })
    .where(eq(tradeAccount.userId, userId))
    .returning()
  if (!row) return json({ error: 'not-a-trade-account' }, 404)
  return json(view(row))
}
