import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, count, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { neighbourRequest, sharedQuote, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { neighbourOfferEmail, neighbourRequestEmail } from '@/lib/email-templates'
import { sameOwner } from '@/lib/mailbox'
import { quoteView } from '@/lib/shared-quotes'

// Neighbour links. Once a customer has accepted a quote, the tradesperson sets the visit day, the postcode
// district and, if they want, their own discount for neighbours. The customer gets a personal link to share with
// their street. Neighbours in the same district can ask for a visit the same day.
//
// Kept honest by construction:
//   - "This week" is only said when the visit really is within the next 7 days, and requests close once it's passed.
//   - Any discount is the tradesperson's own offer, set by them. Hobwell sets no prices and takes no payment.
//   - The neighbour page never shows the customer's name, address, email or price.
//   - Hobwell sends nothing to neighbours who haven't asked; the customer chooses whether to share.

const DAY = 86_400_000
const DISCOUNTS = [0, 5, 10, 15, 20] as const
const MAX_DAYS_AHEAD = 60
const MAX_REQUESTS = 12
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const SHARE_TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const isoDay = (date: Date) => date.toISOString().slice(0, 10)
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')

type Fail = { ok: false; reason: string }
type Ok<T> = { ok: true; value: T }
const fail = (reason: string): Fail => ({ ok: false, reason })

export const isShareToken = (value: string) => SHARE_TOKEN.test(value)

/** The tradesperson sets (or changes) the visit. The first time, the customer is emailed their neighbour link. */
export async function setVisit(userId: string, id: string, body: Record<string, unknown>, link: (path: string) => string): Promise<Ok<true> | Fail> {
  const visitOn = typeof body.visitOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.visitOn) ? body.visitOn : ''
  const area = clean(body.visitArea, 8).toUpperCase().replace(/\s+/g, '')
  const discount = Number(body.discount ?? 0)
  const today = isoDay(new Date())
  if (!visitOn || visitOn < today || visitOn > isoDay(new Date(Date.now() + MAX_DAYS_AHEAD * DAY))) return fail('bad-visit-date')
  if (!DISTRICT.test(area)) return fail('bad-area')
  if (!(DISCOUNTS as readonly number[]).includes(discount)) return fail('bad-discount')

  const [quote] = await db.select().from(sharedQuote).where(and(eq(sharedQuote.id, id), eq(sharedQuote.tradeUserId, userId))).limit(1)
  if (!quote) return fail('not-found')
  if (quote.status !== 'accepted' || !quote.customerEmail) return fail('not-accepted')

  // The link is only ever created once: coalesce keeps an existing token, and Postgres runs simultaneous updates to
  // this row one after the other, so a second save sees the first one's token. Only the save whose token was kept
  // emails the customer, so they never get a link that doesn't work.
  const candidate = randomBytes(24).toString('base64url')
  const [saved] = await db
    .update(sharedQuote)
    .set({ visitOn, visitArea: area, neighbourDiscount: discount || null, shareToken: sql`coalesce(${sharedQuote.shareToken}, ${candidate})`, updatedAt: new Date() })
    .where(and(eq(sharedQuote.id, id), eq(sharedQuote.tradeUserId, userId), eq(sharedQuote.status, 'accepted')))
    .returning({ shareToken: sharedQuote.shareToken })
  if (!saved) return fail('not-accepted')
  if (saved.shareToken === candidate) {
    const view = await quoteView(id)
    await sendEmail({ to: quote.customerEmail, ...neighbourOfferEmail({ businessName: view?.business.name ?? 'Your tradesperson', title: quote.title, visitOn, discount }, link(`/n/${candidate}`), link) })
  }
  return { ok: true, value: true }
}

export type NeighbourView = NonNullable<Awaited<ReturnType<typeof neighbourView>>>

/** What the neighbour page shows. Deliberately nothing about the customer. */
export async function neighbourView(token: string) {
  if (!isShareToken(token)) return null
  const [quote] = await db.select().from(sharedQuote).where(eq(sharedQuote.shareToken, token)).limit(1)
  if (!quote || !quote.visitOn || !quote.visitArea) return null
  const view = await quoteView(quote.id)
  if (!view) return null
  const today = isoDay(new Date())
  const daysAway = Math.round((Date.parse(`${quote.visitOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY)
  const [{ requests }] = await db.select({ requests: count() }).from(neighbourRequest).where(eq(neighbourRequest.quoteId, quote.id))
  const open = ['accepted', 'done', 'confirmed'].includes(quote.status) && daysAway >= 0 && requests < MAX_REQUESTS
  return {
    token,
    job: quote.title,
    visitOn: quote.visitOn,
    area: quote.visitArea,
    discount: quote.neighbourDiscount ?? 0,
    thisWeek: daysAway >= 0 && daysAway <= 7,
    state: quote.status === 'withdrawn' ? ('withdrawn' as const) : daysAway < 0 ? ('passed' as const) : open ? ('open' as const) : ('full' as const),
    business: view.business,
  }
}

/** A neighbour asks for a visit. Only in the same district, only while the visit is ahead, and capped per link. */
export async function requestVisit(body: Record<string, unknown> | null, link: (path: string) => string): Promise<Ok<true> | Fail> {
  const token = typeof body?.token === 'string' ? body.token : ''
  const name = clean(body?.name, 80)
  const email = clean(body?.email, 254).toLowerCase()
  const phone = clean(body?.phone, 20)
  const postcodeMatch = clean(body?.postcode, 10).toUpperCase().match(POSTCODE)
  const note = clean(body?.note, 500)
  if (!isShareToken(token)) return fail('not-found')
  if (name.length < 2) return fail('bad-name')
  if (!EMAIL.test(email)) return fail('bad-email')
  if (phone && !/^[+\d][\d\s()-]{6,19}$/.test(phone)) return fail('bad-phone')
  if (!postcodeMatch) return fail('bad-postcode')

  const view = await neighbourView(token)
  if (!view) return fail('not-found')
  if (view.state !== 'open') return fail(view.state)
  if (postcodeMatch[1] !== view.area) return fail('other-area')

  const [quote] = await db.select({ id: sharedQuote.id, tradeUserId: sharedQuote.tradeUserId }).from(sharedQuote).where(eq(sharedQuote.shareToken, token)).limit(1)
  const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, quote.tradeUserId)).limit(1)
  if (owner && sameOwner(owner.email, email)) return fail('own-email')

  const postcode = `${postcodeMatch[1]} ${postcodeMatch[2]}`
  // The cap is enforced again here atomically: locking the quote's row makes simultaneous requests for the same
  // link wait their turn, so the count and the insert can't interleave and push it past MAX_REQUESTS.
  const saved = await db.transaction(async tx => {
    await tx.execute(sql`SELECT 1 FROM shared_quote WHERE id = ${quote.id} FOR UPDATE`)
    const [{ requests }] = await tx.select({ requests: count() }).from(neighbourRequest).where(eq(neighbourRequest.quoteId, quote.id))
    if (requests >= MAX_REQUESTS) return false
    await tx.insert(neighbourRequest).values({ quoteId: quote.id, name, email, phone: phone || null, postcode, note })
    return true
  })
  if (!saved) return fail('full')
  if (owner) {
    await sendEmail({ to: owner.email, ...neighbourRequestEmail(owner, { job: view.job, visitOn: view.visitOn, name, email, phone, postcode, note }, link) })
  }
  return { ok: true, value: true }
}
