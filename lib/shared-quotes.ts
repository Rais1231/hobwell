import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, asc, desc, eq, gte, inArray, isNull, not, or } from 'drizzle-orm'
import { CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { neighbourRequest, sharedQuote, tradeAccount, tradeCredential, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { quoteAcceptConfirmEmail, quoteAcceptedEmail, quoteOutcomeEmail } from '@/lib/email-templates'
import { invoicesForQuotes } from '@/lib/invoices'
import { sameOwner } from '@/lib/mailbox'
import { credentialState } from '@/lib/matching'
import { openTradeById, publicIdFor } from '@/lib/open-standard'

// Quote links a tradesperson sends to customers they found themselves. Hobwell never contacts anyone first: the
// tradesperson shares the link, and every email after that goes to someone who asked for it on the quote page.
//
// A job only counts on the business's record once the customer has accepted the quote and then confirmed the
// outcome, each time from their own inbox. The business's own email can't do either, and one customer email
// counts for only a few jobs a year with the same business (directJobsFor in lib/open-standard.ts), so friends and
// family can't pad a record.

const DAY = 86_400_000
const LINK_DAYS = 7
const VALID_DAYS = [7, 14, 30, 60] as const
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const QUOTE_ID = /^[A-Za-z0-9_-]{14}$/
const newToken = () => randomBytes(24).toString('base64url')
const newId = () => randomBytes(10).toString('base64url').slice(0, 14)
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export const isQuoteId = (value: string) => QUOTE_ID.test(value)

type Fail = { ok: false; reason: string }
type Ok<T> = { ok: true; value: T }
const fail = (reason: string): Fail => ({ ok: false, reason })

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')

// ---------- The tradesperson's side ----------

/** Quote links need an ID check Hobwell has verified, so the customer always sees who they're dealing with. */
async function canSendQuotes(userId: string) {
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return 'not-a-trade-account'
  const credentials = await db.select().from(tradeCredential).where(and(eq(tradeCredential.userId, userId), eq(tradeCredential.type, 'identity')))
  return credentials.some(c => credentialState(c) === 'verified') ? null : 'identity-not-verified'
}

export async function createQuote(userId: string, body: Record<string, unknown>): Promise<Ok<{ id: string }> | Fail> {
  const blocked = await canSendQuotes(userId)
  if (blocked) return fail(blocked)
  const title = clean(body.title, 120)
  const details = clean(body.details, 2000)
  const pounds = typeof body.price === 'number' ? body.price : Number(body.price)
  const validDays = Number(body.validDays)
  if (title.length < 3) return fail('bad-title')
  if (!Number.isFinite(pounds) || pounds < 1 || pounds > 100_000) return fail('bad-price')
  if (!(VALID_DAYS as readonly number[]).includes(validDays)) return fail('bad-valid-days')
  const id = newId()
  await db.insert(sharedQuote).values({
    id,
    tradeUserId: userId,
    title,
    details,
    pricePence: Math.round(pounds * 100),
    includesVat: body.includesVat !== false,
    validUntil: isoDay(new Date(Date.now() + validDays * DAY)),
  })
  return { ok: true, value: { id } }
}

/** The dashboard shows the latest 100; the data export passes `all` to get every one. */
export async function listQuotes(userId: string, { all = false }: { all?: boolean } = {}) {
  const rows = await db.select().from(sharedQuote).where(eq(sharedQuote.tradeUserId, userId)).orderBy(desc(sharedQuote.createdAt)).limit(all ? 100_000 : 100)
  const today = isoDay(new Date())
  // Neighbours who asked for a visit through this quote's neighbour link (lib/neighbour-links.ts).
  const requests = rows.length
    ? await db.select().from(neighbourRequest).where(inArray(neighbourRequest.quoteId, rows.map(q => q.id))).orderBy(asc(neighbourRequest.createdAt))
    : []
  const invoices = await invoicesForQuotes(userId, rows.map(q => q.id))
  return rows.map(q => ({
    id: q.id,
    title: q.title,
    pricePence: q.pricePence,
    includesVat: q.includesVat,
    validUntil: q.validUntil,
    status: q.status === 'sent' && q.validUntil < today ? 'expired' : q.status,
    // Shown once the customer has confirmed they accept: they gave it on the quote page to be contacted about it.
    customerEmail: ['accepted', 'done', 'confirmed', 'problem'].includes(q.status) ? q.customerEmail : null,
    visit: q.visitOn && q.visitArea ? { on: q.visitOn, area: q.visitArea, discount: q.neighbourDiscount ?? 0, sharePath: q.shareToken ? `/n/${q.shareToken}` : null } : null,
    neighbours: requests
      .filter(r => r.quoteId === q.id)
      .map(r => ({ name: r.name, email: r.email, phone: r.phone, postcode: r.postcode, note: r.note, createdAt: r.createdAt.toISOString() })),
    // The live (not cancelled) invoice for this job, if there is one (lib/invoices.ts).
    invoice: invoices.get(q.id) ?? null,
    createdAt: q.createdAt.toISOString(),
  }))
}

/** Withdraw (any time before the job is marked done) or mark done (once accepted), which asks the customer. */
export async function updateQuote(userId: string, id: string, action: unknown, link: (path: string) => string): Promise<Ok<true> | Fail> {
  if (!isQuoteId(id)) return fail('not-found')
  const [quote] = await db.select().from(sharedQuote).where(and(eq(sharedQuote.id, id), eq(sharedQuote.tradeUserId, userId))).limit(1)
  if (!quote) return fail('not-found')

  if (action === 'withdraw') {
    const [updated] = await db
      .update(sharedQuote)
      .set({ status: 'withdrawn', acceptToken: null, updatedAt: new Date() })
      .where(and(eq(sharedQuote.id, id), inArray(sharedQuote.status, ['sent', 'pending_accept', 'accepted'])))
      .returning()
    return updated ? { ok: true, value: true } : fail('not-allowed')
  }

  if (action === 'done') {
    const outcomeToken = newToken()
    const [updated] = await db
      .update(sharedQuote)
      .set({ status: 'done', doneAt: new Date(), outcomeToken, updatedAt: new Date() })
      .where(and(eq(sharedQuote.id, id), eq(sharedQuote.status, 'accepted')))
      .returning()
    if (!updated?.customerEmail) return fail('not-allowed')
    const business = await businessName(userId)
    await sendEmail({ to: updated.customerEmail, ...quoteOutcomeEmail({ businessName: business, title: updated.title }, link(`/q/${id}?outcome=${outcomeToken}`), link) })
    return { ok: true, value: true }
  }

  return fail('bad-action')
}

async function businessName(userId: string) {
  const [account] = await db.select({ businessName: tradeAccount.businessName }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  return account?.businessName ?? 'Your tradesperson'
}

// ---------- The customer's side ----------

export type QuoteView = NonNullable<Awaited<ReturnType<typeof quoteView>>>

/** A business as customers see it on its quote and sign-off pages: name, checks, company, public record. */
export async function businessViewFor(tradeUserId: string) {
  const [account] = await db.select().from(tradeAccount).where(eq(tradeAccount.userId, tradeUserId)).limit(1)
  if (!account) return null
  const credentials = (await db.select().from(tradeCredential).where(eq(tradeCredential.userId, tradeUserId)))
    .filter(c => credentialState(c) === 'verified')
    .map(c => ({ label: CREDENTIALS[c.type as CredentialType]?.label ?? c.type, scheme: c.scheme, checkedOn: c.checkedAt?.toISOString().slice(0, 10) ?? null, expiresOn: c.expiresOn }))
  const record = await openTradeById(publicIdFor(tradeUserId))
  return { name: account.businessName, trade: account.trade, companyNumber: account.companyNumber, companyBlocked: account.companyBlocked, credentials, recordId: record?.id ?? null }
}

/** Everything the public quote page shows. Never the tradesperson's email or phone, never the customer's email. */
export async function quoteView(id: string) {
  if (!isQuoteId(id)) return null
  const [quote] = await db.select().from(sharedQuote).where(eq(sharedQuote.id, id)).limit(1)
  if (!quote) return null
  const business = await businessViewFor(quote.tradeUserId)
  if (!business) return null
  const today = isoDay(new Date())
  return {
    id: quote.id,
    title: quote.title,
    details: quote.details,
    pricePence: quote.pricePence,
    includesVat: quote.includesVat,
    validUntil: quote.validUntil,
    createdAt: quote.createdAt.toISOString().slice(0, 10),
    status: quote.status === 'sent' && quote.validUntil < today ? 'expired' : quote.status,
    // Once the tradesperson has set the visit: the customer's neighbour link and what it offers.
    share:
      quote.shareToken && quote.visitOn && quote.visitArea
        ? { path: `/n/${quote.shareToken}`, visitOn: quote.visitOn, area: quote.visitArea, discount: quote.neighbourDiscount ?? 0 }
        : null,
    business,
  }
}

/** The customer enters their email to accept. Nothing is accepted until they click the link we send them. */
export async function requestAccept(body: Record<string, unknown> | null, link: (path: string) => string): Promise<Ok<true> | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!isQuoteId(id)) return fail('not-found')
  if (!EMAIL.test(email) || email.length > 254) return fail('bad-email')
  const [quote] = await db.select().from(sharedQuote).where(eq(sharedQuote.id, id)).limit(1)
  if (!quote) return fail('not-found')
  if (!['sent', 'pending_accept'].includes(quote.status) || quote.validUntil < isoDay(new Date())) return fail('not-open')
  const [owner] = await db.select({ email: user.email }).from(user).where(eq(user.id, quote.tradeUserId)).limit(1)
  // Aliases of the business's own inbox (name+1@…) and other addresses on its own domain count as its own email.
  if (owner && sameOwner(owner.email, email)) return fail('own-email')

  // While someone's acceptance link is still live, only that same email can ask again (for a fresh link). A
  // forwarded quote link mustn't let another address take over the customer's pending acceptance.
  const linkLive = gte(sharedQuote.updatedAt, new Date(Date.now() - LINK_DAYS * DAY))
  const acceptToken = newToken()
  const [updated] = await db
    .update(sharedQuote)
    .set({ status: 'pending_accept', customerEmail: email, acceptToken, updatedAt: new Date() })
    .where(
      and(
        eq(sharedQuote.id, id),
        or(eq(sharedQuote.status, 'sent'), and(eq(sharedQuote.status, 'pending_accept'), or(eq(sharedQuote.customerEmail, email), isNull(sharedQuote.customerEmail), not(linkLive)))),
      ),
    )
    .returning()
  if (!updated && quote.status === 'pending_accept') return fail('pending-other')
  if (!updated) return fail('not-open')
  const business = await businessName(quote.tradeUserId)
  await sendEmail({ to: email, ...quoteAcceptConfirmEmail({ businessName: business, title: quote.title, pricePence: quote.pricePence }, link(`/q/${id}?accept=${acceptToken}`), link) })
  return { ok: true, value: true }
}

/** The button on the page the confirmation email opens. Tells the tradesperson, with the customer's email. */
export async function confirmAccept(body: Record<string, unknown> | null, link: (path: string) => string): Promise<Ok<true> | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const token = typeof body?.token === 'string' ? body.token : ''
  if (!isQuoteId(id) || !TOKEN.test(token)) return fail('bad-link')
  const [updated] = await db
    .update(sharedQuote)
    .set({ status: 'accepted', acceptToken: null, acceptedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(sharedQuote.id, id), eq(sharedQuote.acceptToken, token), eq(sharedQuote.status, 'pending_accept'), gte(sharedQuote.updatedAt, new Date(Date.now() - LINK_DAYS * DAY))))
    .returning()
  if (!updated) return fail('bad-link')
  const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, updated.tradeUserId)).limit(1)
  if (owner && updated.customerEmail) {
    await sendEmail({ to: owner.email, ...quoteAcceptedEmail(owner, { title: updated.title, pricePence: updated.pricePence, customerEmail: updated.customerEmail }, link) })
  }
  return { ok: true, value: true }
}

/** After the tradesperson marks it done: did it go as quoted? Only "yes" counts on the record. */
export async function recordOutcome(body: Record<string, unknown> | null): Promise<Ok<'confirmed' | 'problem'> | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const token = typeof body?.token === 'string' ? body.token : ''
  const result = body?.result === 'kept' ? 'confirmed' : body?.result === 'problem' ? 'problem' : null
  if (!isQuoteId(id) || !TOKEN.test(token) || !result) return fail('bad-link')
  const [updated] = await db
    .update(sharedQuote)
    .set({ status: result, outcomeToken: null, outcomeAt: new Date(), updatedAt: new Date() })
    .where(and(eq(sharedQuote.id, id), eq(sharedQuote.outcomeToken, token), eq(sharedQuote.status, 'done')))
    .returning()
  return updated ? { ok: true, value: result } : fail('bad-link')
}
