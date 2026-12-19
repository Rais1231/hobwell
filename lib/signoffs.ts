import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { signoffConfirmEmail, signoffProblemEmail, signoffPutRightEmail, signoffSignedEmail } from '@/lib/email-templates'
import { sameOwner } from '@/lib/mailbox'
import { businessViewFor } from '@/lib/shared-quotes'

// Work sign-off records. A business records a finished job, however it found the customer, and shares the
// /sign/<id> link. The customer signs it off from their own inbox, which:
//   - gives them a dated record of completion and the warranty, with a way to report a problem during it;
//   - counts on the business's public record (lib/open-standard.ts), with the same caps as quote links, so friends
//     and family can't pad it.
// Hobwell only emails the customer after they ask to sign off. Signing off is a button press on the record page,
// never just opening an email link, because mail scanners open links on their own.

const DAY = 86_400_000
const ID = /^[A-Za-z0-9_-]{16}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const WARRANTY = [0, 1, 3, 6, 12, 24, 60, 120]
const newId = () => randomBytes(12).toString('base64url')
const newToken = () => randomBytes(24).toString('base64url')
const isoDay = (d: Date) => d.toISOString().slice(0, 10)
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')

/** Adds a dated event to the record's trail in the same update, so earlier problems and fixes are never lost. */
const appendEvent = (type: 'problem' | 'put-right') => sql`${jobSignoff.events} || ${JSON.stringify([{ type, at: new Date().toISOString() }])}::jsonb`

type Fail = { ok: false; reason: string }
const fail = (reason: string): Fail => ({ ok: false, reason })

/** The date the warranty runs to, or null if there isn't one. */
export function warrantyUntil(completedOn: string, months: number) {
  if (!months) return null
  const d = new Date(`${completedOn}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return isoDay(d)
}

// ---------- The business's side ----------

export async function createSignoff(userId: string, body: Record<string, unknown> | null): Promise<{ ok: true; id: string } | Fail> {
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return fail('not-a-trade-account')
  const title = clean(body?.title, 120)
  const notes = clean(body?.notes, 1000)
  const completedOn = typeof body?.completedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.completedOn) ? body.completedOn : ''
  const today = isoDay(new Date())
  const price = body?.price === '' || body?.price == null ? null : Number(body.price)
  const warrantyMonths = Number(body?.warrantyMonths ?? 0)
  if (title.length < 3) return fail('bad-title')
  if (!completedOn || completedOn > today || completedOn < isoDay(new Date(Date.now() - 365 * DAY))) return fail('bad-date')
  if (price !== null && (!Number.isFinite(price) || price < 1 || price > 1_000_000)) return fail('bad-price')
  if (!WARRANTY.includes(warrantyMonths)) return fail('bad-warranty')
  const id = newId()
  await db.insert(jobSignoff).values({ id, tradeUserId: userId, title, notes, completedOn, pricePence: price === null ? null : Math.round(price * 100), warrantyMonths })
  return { ok: true, id }
}

/** The business's own records for the dashboard, newest first. Customer emails are never shown here. */
export async function listSignoffs(userId: string) {
  const rows = await db.select().from(jobSignoff).where(eq(jobSignoff.tradeUserId, userId)).orderBy(desc(jobSignoff.createdAt)).limit(100)
  return rows.map(s => ({
    id: s.id,
    title: s.title,
    completedOn: s.completedOn,
    pricePence: s.pricePence,
    warrantyMonths: s.warrantyMonths,
    warrantyUntil: warrantyUntil(s.completedOn, s.warrantyMonths),
    status: s.putRightAt ? 'put-right' : s.problemAt ? 'problem' : s.signedAt ? 'signed' : 'waiting',
    signedAt: s.signedAt?.toISOString() ?? null,
    problemAt: s.problemAt?.toISOString() ?? null,
    problemNote: s.problemAt ? s.problemNote : null,
    putRightAt: s.putRightAt?.toISOString() ?? null,
  }))
}

/** Withdraw a record nobody has signed yet, or mark a reported problem as put right (the customer is told). */
export async function updateSignoff(userId: string, id: string, action: unknown, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  if (!ID.test(id)) return fail('not-found')
  const [s] = await db.select().from(jobSignoff).where(and(eq(jobSignoff.id, id), eq(jobSignoff.tradeUserId, userId))).limit(1)
  if (!s) return fail('not-found')
  if (action === 'withdraw') {
    if (s.signedAt) return fail('already-signed')
    await db.delete(jobSignoff).where(and(eq(jobSignoff.id, id), eq(jobSignoff.tradeUserId, userId), isNull(jobSignoff.signedAt)))
    return { ok: true }
  }
  if (action === 'put-right') {
    if (!s.problemAt || s.putRightAt) return fail('no-open-problem')
    const [done] = await db
      .update(jobSignoff)
      .set({ putRightAt: new Date(), events: appendEvent('put-right') })
      .where(and(eq(jobSignoff.id, id), eq(jobSignoff.tradeUserId, userId), isNotNull(jobSignoff.problemAt), isNull(jobSignoff.putRightAt)))
      .returning({ id: jobSignoff.id })
    if (done && s.customerEmail) {
      const business = await businessViewFor(userId)
      await sendEmail({ to: s.customerEmail, ...signoffPutRightEmail({ businessName: business?.name ?? 'The business', title: s.title }, link(`/sign/${id}?t=${s.customerToken}`), link) })
    }
    return { ok: true }
  }
  return fail('bad-action')
}

// ---------- The customer's side ----------

/** The customer asks to sign off. The link goes only to the email they enter. */
export async function requestSignoff(body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const email = clean(body?.email, 254).toLowerCase()
  if (!ID.test(id)) return fail('not-found')
  if (!EMAIL.test(email)) return fail('bad-email')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  if (!s) return fail('not-found')
  if (s.signedAt) return fail('already-signed')
  const [owner] = await db.select({ email: user.email }).from(user).where(eq(user.id, s.tradeUserId)).limit(1)
  // A business can't sign off its own work, including from an alias of its own address.
  if (owner && sameOwner(owner.email, email)) return fail('own-email')
  const token = newToken()
  const [updated] = await db
    .update(jobSignoff)
    .set({ customerEmail: email, customerToken: token, tokenSentAt: new Date() })
    .where(and(eq(jobSignoff.id, id), isNull(jobSignoff.signedAt)))
    .returning({ id: jobSignoff.id })
  if (!updated) return fail('already-signed')
  const business = await businessViewFor(s.tradeUserId)
  await sendEmail({ to: email, ...signoffConfirmEmail({ businessName: business?.name ?? 'The business', title: s.title, completedOn: s.completedOn }, link(`/sign/${id}?t=${token}`), link) })
  return { ok: true }
}

/** Which record a customer link opens, if the token is right. */
export async function tokenMatches(id: string, token: string) {
  if (!ID.test(id) || !TOKEN.test(token)) return false
  const [s] = await db.select({ token: jobSignoff.customerToken }).from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  return Boolean(s?.token && s.token === token)
}

/** The "Sign off" button. Confirm links last 14 days; the token then stays as the customer's key for the warranty. */
export async function signOff(token: string, link: (path: string) => string): Promise<{ ok: true; id: string } | Fail> {
  if (!TOKEN.test(token)) return fail('expired')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.customerToken, token)).limit(1)
  if (!s || s.signedAt || !s.tokenSentAt || s.tokenSentAt.getTime() < Date.now() - 14 * DAY) return fail('expired')
  const [done] = await db.update(jobSignoff).set({ signedAt: new Date() }).where(and(eq(jobSignoff.customerToken, token), isNull(jobSignoff.signedAt))).returning({ id: jobSignoff.id })
  if (!done) return fail('expired')
  const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, s.tradeUserId)).limit(1)
  if (owner) await sendEmail({ to: owner.email, ...signoffSignedEmail(owner, { title: s.title }, link) })
  return { ok: true, id: done.id }
}

/** During the warranty, the signed-off customer reports a problem from their link. The business is emailed. */
export async function reportProblem(body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  const token = typeof body?.token === 'string' ? body.token : ''
  const note = clean(body?.note, 1000)
  if (!TOKEN.test(token)) return fail('expired')
  if (note.length < 10) return fail('bad-note')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.customerToken, token)).limit(1)
  if (!s || !s.signedAt) return fail('expired')
  const until = warrantyUntil(s.completedOn, s.warrantyMonths)
  if (!until || until < isoDay(new Date())) return fail('out-of-warranty')
  if (s.problemAt && !s.putRightAt) return fail('already-open')
  await db.update(jobSignoff).set({ problemAt: new Date(), problemNote: note, putRightAt: null, events: appendEvent('problem') }).where(eq(jobSignoff.id, s.id))
  const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, s.tradeUserId)).limit(1)
  if (owner) await sendEmail({ to: owner.email, ...signoffProblemEmail(owner, { title: s.title, note, customerEmail: s.customerEmail ?? '' }, link) })
  return { ok: true }
}

export type SignoffView = NonNullable<Awaited<ReturnType<typeof signoffView>>>

/** What /sign/<id> shows: the job, the business and its checks, and the sign-off and warranty trail. */
export async function signoffView(id: string) {
  if (!ID.test(id)) return null
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  if (!s) return null
  const business = await businessViewFor(s.tradeUserId)
  if (!business) return null
  return {
    id: s.id,
    title: s.title,
    notes: s.notes,
    completedOn: s.completedOn,
    pricePence: s.pricePence,
    warrantyMonths: s.warrantyMonths,
    warrantyUntil: warrantyUntil(s.completedOn, s.warrantyMonths),
    signedAt: s.signedAt?.toISOString() ?? null,
    problemAt: s.problemAt?.toISOString() ?? null,
    putRightAt: s.putRightAt?.toISOString() ?? null,
    events: (s.events ?? []).filter(e => (e.type === 'problem' || e.type === 'put-right') && typeof e.at === 'string'),
    createdAt: s.createdAt.toISOString(),
    business,
  }
}
