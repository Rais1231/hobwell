import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, desc, eq, gte, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, slotOffer, tradeAccount, tradeSlot, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { slotOfferEmail } from '@/lib/email-templates'
import { addTradeToBrief, isQualifiedFor } from '@/lib/matching'
import { businessViewFor } from '@/lib/shared-quotes'

// "Free slot" offers. A trade with a gap in the next few days (a cancellation, a quiet day) says so in one tap,
// optionally with a discount off their own quote for a job booked into it. Homeowners told about it are only those
// with an open brief for that trade, in a district the trade covers, that the trade is qualified for and that
// still has room under its three professionals: so the message is about a job they asked for help with, not
// marketing. Asking the trade to quote adds them to that brief; the quote, choice and fee work as normal.
//
// The discount is a promise about the trade's own quote ("15% off their quote"), never compared with a usual or
// previous price, so there's no reference price to substantiate.

const DAY = 86_400_000
const DAYS_AHEAD = 7
const PARTS = ['day', 'morning', 'afternoon'] as const
const DISCOUNTS = [0, 5, 10, 15, 20, 25] as const
const MAX_OPEN_SLOTS = 3
const MAX_OFFERS_PER_SLOT = 20
const BRIEF_WINDOW_DAYS = 14
const LIVE_MATCH = ['sent', 'quoted', 'awaiting_fee', 'chosen']
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const newToken = () => randomBytes(24).toString('base64url')
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

type Fail = { ok: false; reason: string }
const fail = (reason: string): Fail => ({ ok: false, reason })

export type SlotPart = (typeof PARTS)[number]
export const slotDayText = (onDate: string, part: string) => {
  const day = new Date(`${onDate}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })
  return part === 'morning' ? `${day}, morning` : part === 'afternoon' ? `${day}, afternoon` : day
}

/** The trade's upcoming slots for the dashboard, with how many homeowners were told and how many asked. */
/**
 * Open free slots in the next week for listed businesses, by public record ID, for AI assistants answering "who can
 * come tomorrow?". Only the day and part of day: never the discount, which stays for homeowners with a matching job.
 */
export async function upcomingSlotsByRecord(recordIds: readonly string[], publicIdFor: (userId: string) => string) {
  const wanted = new Set(recordIds)
  const out = new Map<string, { date: string; part: string }[]>()
  if (!wanted.size) return out
  const today = isoDay(new Date())
  const last = isoDay(new Date(Date.now() + DAYS_AHEAD * DAY))
  const rows = await db
    .select({ tradeUserId: tradeSlot.tradeUserId, onDate: tradeSlot.onDate, part: tradeSlot.part })
    .from(tradeSlot)
    .where(and(eq(tradeSlot.status, 'open'), gte(tradeSlot.onDate, today), sql`${tradeSlot.onDate} <= ${last}`))
    .orderBy(tradeSlot.onDate)
    .limit(500)
  for (const row of rows) {
    const id = publicIdFor(row.tradeUserId)
    if (!wanted.has(id)) continue
    out.set(id, [...(out.get(id) ?? []), { date: row.onDate, part: row.part }])
  }
  return out
}

export async function listSlots(userId: string) {
  try {
    const slots = await db
      .select()
      .from(tradeSlot)
      .where(and(eq(tradeSlot.tradeUserId, userId), eq(tradeSlot.status, 'open'), gte(tradeSlot.onDate, isoDay(new Date()))))
      .orderBy(tradeSlot.onDate)
    if (!slots.length) return []
    const counts = await db
      .select({ slotId: slotOffer.slotId, told: sql<number>`count(*)::int`, asked: sql<number>`count(${slotOffer.askedAt})::int` })
      .from(slotOffer)
      .where(inArray(slotOffer.slotId, slots.map(s => s.id)))
      .groupBy(slotOffer.slotId)
    const byId = new Map(counts.map(c => [c.slotId, c]))
    return slots.map(s => ({ id: s.id, onDate: s.onDate, part: s.part, discount: s.discount, label: slotDayText(s.onDate, s.part), told: byId.get(s.id)?.told ?? 0, asked: byId.get(s.id)?.asked ?? 0 }))
  } catch (error) {
    console.warn('[slots] could not list slots:', error instanceof Error ? error.message : error)
    return []
  }
}

/** Saves a free slot and tells matching homeowners. Returns how many were told. */
export async function createSlot(userId: string, body: Record<string, unknown>, link: (path: string) => string) {
  const onDate = typeof body.onDate === 'string' ? body.onDate : ''
  const part = typeof body.part === 'string' ? body.part : ''
  const discount = Number(body.discount ?? 0)
  const today = isoDay(new Date())
  const last = isoDay(new Date(Date.now() + DAYS_AHEAD * DAY))
  if (!/^\d{4}-\d{2}-\d{2}$/.test(onDate) || onDate < today || onDate > last) return fail('bad-date')
  if (!(PARTS as readonly string[]).includes(part)) return fail('bad-part')
  if (!(DISCOUNTS as readonly number[]).includes(discount)) return fail('bad-discount')

  const [account] = await db.select({ services: tradeAccount.services, areas: tradeAccount.areas }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return fail('not-a-trade-account')
  if (!account.services.length || !account.areas.length) return fail('no-services-or-areas')
  // Counted and inserted under a per-business lock, so simultaneous requests can't get past the cap.
  const slot = await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`free-slot:${userId}`}))`)
    const open = await tx.select({ id: tradeSlot.id }).from(tradeSlot).where(and(eq(tradeSlot.tradeUserId, userId), eq(tradeSlot.status, 'open'), gte(tradeSlot.onDate, today)))
    if (open.length >= MAX_OPEN_SLOTS) return null
    return (await tx.insert(tradeSlot).values({ tradeUserId: userId, onDate, part, discount }).returning())[0]
  })
  if (!slot) return fail('too-many-slots')

  // Open briefs for this trade's services and areas, recent, that this trade isn't already on.
  const briefs = await db
    .select()
    .from(jobBrief)
    .where(
      and(
        inArray(jobBrief.status, ['open', 'unmatched']),
        inArray(jobBrief.service, account.services),
        inArray(jobBrief.outward, account.areas),
        gte(jobBrief.createdAt, new Date(Date.now() - BRIEF_WINDOW_DAYS * DAY)),
      ),
    )
    .orderBy(desc(jobBrief.createdAt))
    .limit(100)
  if (!briefs.length) return { ok: true as const, value: { id: slot.id, told: 0 } }

  const ids = briefs.map(b => b.id)
  const [matches, recentOffers] = await Promise.all([
    db.select({ briefId: briefMatch.briefId, tradeUserId: briefMatch.tradeUserId, status: briefMatch.status }).from(briefMatch).where(inArray(briefMatch.briefId, ids)),
    // One slot email per brief per day at most, whoever's slot it is.
    db.select({ briefId: slotOffer.briefId }).from(slotOffer).where(and(inArray(slotOffer.briefId, ids), gte(slotOffer.sentAt, new Date(Date.now() - DAY)))),
  ])
  const toldToday = new Set(recentOffers.map(o => o.briefId))
  const eligible = briefs.filter(b => {
    const mine = matches.filter(m => m.briefId === b.id)
    return b.userId !== userId && !toldToday.has(b.id) && !mine.some(m => m.tradeUserId === userId) && mine.filter(m => LIVE_MATCH.includes(m.status)).length < 3
  })

  const business = await businessViewFor(userId)
  let told = 0
  for (const brief of eligible) {
    if (told >= MAX_OFFERS_PER_SLOT) break
    if (!(await isQualifiedFor(userId, brief))) continue
    const token = newToken()
    // The once-a-day check is repeated under a per-brief lock, so two businesses posting slots at the same moment
    // can't both email the same homeowner.
    const offer = await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`free-slot-brief:${brief.id}`}))`)
      const [recent] = await tx.select({ id: slotOffer.id }).from(slotOffer).where(and(eq(slotOffer.briefId, brief.id), gte(slotOffer.sentAt, new Date(Date.now() - DAY)))).limit(1)
      if (recent) return null
      return (await tx.insert(slotOffer).values({ slotId: slot.id, briefId: brief.id, token }).onConflictDoNothing().returning({ id: slotOffer.id }))[0] ?? null
    })
    if (!offer) continue
    const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, brief.userId)).limit(1)
    if (!owner) continue
    await sendEmail({
      to: owner.email,
      ...slotOfferEmail({ name: owner.name }, { businessName: business?.name ?? 'A checked professional', trade: business?.trade ?? brief.service, when: slotDayText(onDate, part), discount, briefTitle: brief.title }, link(`/slot/${token}`), link),
    })
    told++
  }
  return { ok: true as const, value: { id: slot.id, told } }
}

/** The trade withdraws a slot (booked up after all). Links already sent then say it's gone. */
export async function withdrawSlot(userId: string, slotId: number) {
  const [done] = await db.update(tradeSlot).set({ status: 'withdrawn' }).where(and(eq(tradeSlot.id, slotId), eq(tradeSlot.tradeUserId, userId), eq(tradeSlot.status, 'open'))).returning({ id: tradeSlot.id })
  return done ? { ok: true as const } : fail('not-found')
}

/** What the homeowner's offer page shows: the business, the slot, and their own brief's title. */
export async function offerView(token: string) {
  if (!TOKEN.test(token)) return null
  const [row] = await db
    .select({ offer: slotOffer, slot: tradeSlot, brief: { id: jobBrief.id, title: jobBrief.title, status: jobBrief.status } })
    .from(slotOffer)
    .innerJoin(tradeSlot, eq(tradeSlot.id, slotOffer.slotId))
    .innerJoin(jobBrief, eq(jobBrief.id, slotOffer.briefId))
    .where(eq(slotOffer.token, token))
    .limit(1)
  if (!row) return null
  const business = await businessViewFor(row.slot.tradeUserId)
  if (!business) return null
  const past = row.slot.onDate < isoDay(new Date())
  const state = row.offer.askedAt ? 'asked' : row.slot.status !== 'open' ? 'withdrawn' : past ? 'past' : !['open', 'unmatched'].includes(row.brief.status) ? 'brief-closed' : 'open'
  return { token, state, when: slotDayText(row.slot.onDate, row.slot.part), discount: row.slot.discount, briefTitle: row.brief.title, business }
}

export type OfferView = NonNullable<Awaited<ReturnType<typeof offerView>>>

/** "Ask them to quote": adds the trade to the homeowner's brief, if the slot and brief are still open. */
export async function askToQuote(token: string, link: (path: string) => string) {
  if (!TOKEN.test(token)) return fail('not-found')
  const [row] = await db.select({ offer: slotOffer, slot: tradeSlot }).from(slotOffer).innerJoin(tradeSlot, eq(tradeSlot.id, slotOffer.slotId)).where(eq(slotOffer.token, token)).limit(1)
  if (!row) return fail('not-found')
  if (row.offer.askedAt) return { ok: true as const }
  if (row.slot.status !== 'open' || row.slot.onDate < isoDay(new Date())) return fail('slot-gone')
  // Claim the offer first, so the same link clicked twice is only processed once; release it if the trade can't be added.
  const [claimed] = await db.update(slotOffer).set({ askedAt: new Date() }).where(and(eq(slotOffer.id, row.offer.id), isNull(slotOffer.askedAt))).returning({ id: slotOffer.id })
  if (!claimed) return { ok: true as const }
  const added = await addTradeToBrief(row.offer.briefId, row.slot.tradeUserId, link)
  if (!added.ok) {
    await db.update(slotOffer).set({ askedAt: null }).where(eq(slotOffer.id, row.offer.id))
    return added
  }
  return { ok: true as const }
}
