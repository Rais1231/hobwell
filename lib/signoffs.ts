import 'server-only'
import { randomBytes } from 'node:crypto'
import { del } from '@vercel/blob'
import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, signoffFile, tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { handoverEmail, signoffConfirmEmail, signoffFinishedEmail, signoffLockedEmail, signoffProblemEmail, signoffPutRightEmail, signoffReplyEmail, signoffSignedEmail } from '@/lib/email-templates'
import { after } from 'next/server'
import { handoverFor } from '@/lib/handover'
import { pingIndexNow } from '@/lib/indexnow'
import { ISSUER, issueReceipt, receiptUrl } from '@/lib/receipts'
import { sameOwner } from '@/lib/mailbox'
import { openTrades, publicIdFor } from '@/lib/open-standard'
import { businessViewFor } from '@/lib/shared-quotes'
import { CERTIFICATE_TYPES, isCertificateType } from '@/lib/signoff-files'

// Scope locks and work records (/lock/<id>), for any job, however the business found the customer.
//
//   Before work (optional): the business shares the link; the customer confirms their email and taps "Lock this
//   scope", fixing the scope, price, dates and warranty. After that, only the customer who locked it can sign off.
//   After work: the business marks it finished (or creates the record afterwards), and the customer signs it off,
//   answering whether the price stayed as agreed and the work was done as agreed.
//   The warranty trail: problems reported during the warranty, and when they were put right, all dated.
//
// Signed-off jobs done as agreed count on the business's public record (lib/open-standard.ts, same caps as quote
// links). With the customer's say-so, an anonymised record (no names, emails or addresses) is published on the
// business's check page and the homepage. Private feedback goes both ways and is never public: the customer's
// goes to the business; the business's note about the customer is disclosed to the customer and available to them
// on request (/privacy#sign-offs), and is never used to block anyone.
//
// Hobwell only emails a customer after they've asked to on the record page. Locking and signing off are button
// presses on that page, never just opening an email link, because mail scanners open links on their own.

const DAY = 86_400_000
const ID = /^[A-Za-z0-9_-]{16}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const WARRANTY = [0, 1, 3, 6, 12, 24, 60, 120]
const LINK_DAYS = 14
const PERSONAL_DETAILS = [
  /[^\s@]+@[^\s@]+\.[^\s@]{2,}/,
  /(?:\+?44\s?|\b0)(?:\d[\s-]?){9,10}\b/,
  /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i,
]

export const CUSTOMER_TAGS = ['Communication', 'Timekeeping', 'Tidiness', 'Quality of finish', 'Clear pricing', 'Aftercare'] as const
export const BUSINESS_TAGS = ['Clear about what they wanted', 'Easy to reach', 'Paid on time', 'Changed the scope', 'Access was difficult', 'Paid late'] as const

const newId = () => randomBytes(12).toString('base64url')
const newToken = () => randomBytes(24).toString('base64url')
const isoDay = (d: Date) => d.toISOString().slice(0, 10)
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')
const pickTags = (value: unknown, allowed: readonly string[]) => (Array.isArray(value) ? [...new Set(value.filter((t): t is string => typeof t === 'string' && allowed.includes(t)))] : [])
const validDay = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null)
const linkFresh = (sentAt: Date | null) => Boolean(sentAt && sentAt.getTime() > Date.now() - LINK_DAYS * DAY)

/** Adds a dated event to the record's trail in the same update, so earlier problems and fixes are never lost. */
const appendEvent = (type: 'problem' | 'put-right') => sql`${jobSignoff.events} || ${JSON.stringify([{ type, at: new Date().toISOString() }])}::jsonb`

type Fail = { ok: false; reason: string }
const fail = (reason: string): Fail => ({ ok: false, reason })
type Row = typeof jobSignoff.$inferSelect

/** The date the warranty runs to, or null if there isn't one or the work isn't finished. */
export function warrantyUntil(completedOn: string | null, months: number) {
  if (!months || !completedOn) return null
  const d = new Date(`${completedOn}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return isoDay(d)
}

export type Stage = 'awaiting-lock' | 'locked' | 'awaiting-signoff' | 'signed' | 'problem' | 'put-right'
function stageOf(s: Row): Stage {
  if (s.signedAt) return s.problemAt && !s.putRightAt ? 'problem' : s.putRightAt ? 'put-right' : 'signed'
  if (s.completedOn) return 'awaiting-signoff'
  return s.lockedAt ? 'locked' : 'awaiting-lock'
}

async function ownerOf(tradeUserId: string) {
  const [owner] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, tradeUserId)).limit(1)
  return owner ?? null
}

// ---------- The business's side ----------

/** `stage: 'before'` makes a scope lock for work not started yet; otherwise a record of work already finished. */
export async function createSignoff(userId: string, body: Record<string, unknown> | null): Promise<{ ok: true; id: string } | Fail> {
  const [account] = await db.select({ trade: tradeAccount.trade }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return fail('not-a-trade-account')
  const before = body?.stage === 'before'
  const title = clean(body?.title, 120)
  const notes = clean(body?.notes, 1000)
  const today = isoDay(new Date())
  const price = body?.price === '' || body?.price == null ? null : Number(body.price)
  const warrantyMonths = Number(body?.warrantyMonths ?? 0)
  const areaRaw = clean(body?.postcodeArea, 5).toUpperCase().replace(/\s+/g, '')
  if (areaRaw && !DISTRICT.test(areaRaw)) return fail('bad-area')
  if (title.length < 3) return fail('bad-title')
  if (price !== null && (!Number.isFinite(price) || price < 1 || price > 1_000_000)) return fail('bad-price')
  if (before && price === null) return fail('price-needed')
  if (!WARRANTY.includes(warrantyMonths)) return fail('bad-warranty')
  // Optional open-book split: materials can't be more than the whole price.
  const materials = body?.materials === '' || body?.materials == null ? null : Number(body.materials)
  if (materials !== null && (price === null || !Number.isFinite(materials) || materials < 0 || materials > price)) return fail('bad-materials')
  const materialsAtCost = materials !== null && materials > 0 && body?.materialsAtCost === true

  let completedOn: string | null = null
  let startOn: string | null = null
  let targetOn: string | null = null
  if (before) {
    startOn = validDay(body?.startOn)
    targetOn = validDay(body?.targetOn)
    if ((body?.startOn && !startOn) || (body?.targetOn && !targetOn)) return fail('bad-dates')
    if (startOn && targetOn && targetOn < startOn) return fail('bad-dates')
    if ((startOn && startOn < isoDay(new Date(Date.now() - 30 * DAY))) || (targetOn && targetOn > isoDay(new Date(Date.now() + 730 * DAY)))) return fail('bad-dates')
  } else {
    completedOn = validDay(body?.completedOn)
    if (!completedOn || completedOn > today || completedOn < isoDay(new Date(Date.now() - 365 * DAY))) return fail('bad-date')
  }

  const id = newId()
  await db.insert(jobSignoff).values({
    id,
    tradeUserId: userId,
    title,
    notes,
    tradeCategory: account.trade,
    postcodeArea: areaRaw || null,
    startOn,
    targetOn,
    completedOn,
    pricePence: price === null ? null : Math.round(price * 100),
    materialsPence: materials === null ? null : Math.round(materials * 100),
    materialsAtCost,
    warrantyMonths,
  })
  return { ok: true, id }
}

/** The business's own records for the dashboard, newest first. Customer emails are never shown here. */
export async function listSignoffs(userId: string) {
  const rows = await db.select().from(jobSignoff).where(eq(jobSignoff.tradeUserId, userId)).orderBy(desc(jobSignoff.createdAt)).limit(100)
  const files = rows.length
    ? await db
        .select({ id: signoffFile.id, signoffId: signoffFile.signoffId, name: signoffFile.name, kind: signoffFile.kind, certType: signoffFile.certType, certRef: signoffFile.certRef })
        .from(signoffFile)
        .where(inArray(signoffFile.signoffId, rows.map(r => r.id)))
        .orderBy(signoffFile.createdAt)
        .catch(() => [])
    : []
  return rows.map(s => ({
    id: s.id,
    title: s.title,
    stage: stageOf(s),
    receipts: files.filter(f => f.signoffId === s.id && f.kind !== 'certificate').map(f => ({ id: f.id, name: f.name, url: `/api/signoff-files?id=${f.id}` })),
    certificates: files
      .filter(f => f.signoffId === s.id && f.kind === 'certificate')
      .map(f => ({ id: f.id, name: f.name, label: isCertificateType(f.certType) ? CERTIFICATE_TYPES[f.certType] : 'Certificate', reference: f.certRef, url: `/api/signoff-files?id=${f.id}` })),
    startOn: s.startOn,
    targetOn: s.targetOn,
    completedOn: s.completedOn,
    pricePence: s.pricePence,
    materialsPence: s.materialsPence,
    materialsAtCost: s.materialsAtCost,
    warrantyMonths: s.warrantyMonths,
    warrantyUntil: warrantyUntil(s.completedOn, s.warrantyMonths),
    lockedAt: s.lockedAt?.toISOString() ?? null,
    signedAt: s.signedAt?.toISOString() ?? null,
    priceKept: s.priceKept,
    promiseKept: s.promiseKept,
    isPublic: s.isPublic,
    problemAt: s.problemAt?.toISOString() ?? null,
    problemNote: s.problemAt && !s.putRightAt ? s.problemNote : null,
    customerFeedback: s.signedAt ? { tags: s.customerFeedbackTags, note: s.customerFeedbackNote } : null,
    businessFeedback: { tags: s.businessFeedbackTags, note: s.businessFeedbackNote },
    reply: s.businessReply ? { text: s.businessReply, at: s.businessReplyAt?.toISOString() ?? null } : null,
  }))
}

/**
 * The business's actions on its own record:
 *   withdraw  – delete a record no customer has locked or signed yet
 *   finish    – mark the work finished; a customer who locked it is emailed their sign-off link
 *   put-right – mark a reported problem as put right; the customer is told
 *   feedback  – the business's private note about how the job went with the customer
 */
export async function updateSignoff(userId: string, id: string, body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  if (!ID.test(id)) return fail('not-found')
  const action = body?.action
  const [s] = await db.select().from(jobSignoff).where(and(eq(jobSignoff.id, id), eq(jobSignoff.tradeUserId, userId))).limit(1)
  if (!s) return fail('not-found')
  const mine = and(eq(jobSignoff.id, id), eq(jobSignoff.tradeUserId, userId))

  if (action === 'withdraw') {
    if (s.signedAt || s.lockedAt) return fail('customer-has-it')
    const [gone] = await db.delete(jobSignoff).where(and(mine, isNull(jobSignoff.signedAt), isNull(jobSignoff.lockedAt))).returning({ id: jobSignoff.id })
    // Its materials receipts go with it.
    if (gone) {
      const files = await db.delete(signoffFile).where(eq(signoffFile.signoffId, gone.id)).returning({ pathname: signoffFile.pathname })
      if (files.length) await del(files.map(f => f.pathname)).catch(() => {})
    }
    return { ok: true }
  }

  if (action === 'finish') {
    if (s.completedOn) return fail('already-finished')
    const fresh = s.lockedAt && s.customerEmail ? newToken() : null
    const [done] = await db
      .update(jobSignoff)
      // Parts or materials used, optional: shown on the signed receipt, so no personal details.
      .set({ completedOn: isoDay(new Date()), parts: partsText(body?.parts), ...(fresh ? { customerToken: fresh, tokenSentAt: new Date() } : {}) })
      .where(and(mine, isNull(jobSignoff.completedOn)))
      .returning({ id: jobSignoff.id })
    // The customer locked this scope, so they've asked to hear from us about it: send their sign-off link.
    if (done && fresh && s.customerEmail) {
      const business = await businessViewFor(userId)
      await sendEmail({ to: s.customerEmail, ...signoffFinishedEmail({ businessName: business?.name ?? 'The business', title: s.title }, link(`/lock/${id}?t=${fresh}`), link) })
    }
    return { ok: true }
  }

  if (action === 'put-right') {
    if (!s.problemAt || s.putRightAt) return fail('no-open-problem')
    const [done] = await db
      .update(jobSignoff)
      .set({ putRightAt: new Date(), events: appendEvent('put-right') })
      .where(and(mine, isNotNull(jobSignoff.problemAt), isNull(jobSignoff.putRightAt)))
      .returning({ id: jobSignoff.id })
    if (done) refreshReceipt(id)
    if (done && s.customerEmail && s.customerToken) {
      const business = await businessViewFor(userId)
      await sendEmail({ to: s.customerEmail, ...signoffPutRightEmail({ businessName: business?.name ?? 'The business', title: s.title }, link(`/lock/${id}?t=${s.customerToken}`), link) })
    }
    return { ok: true }
  }

  if (action === 'reply') {
    if (!s.signedAt || !s.isPublic) return fail('not-public')
    const text = clean(body?.text, 600).replace(/\s+/g, ' ')
    if (!text) {
      await db.update(jobSignoff).set({ businessReply: null, businessReplyAt: null }).where(mine)
      return { ok: true }
    }
    if (text.length < 10 || text.length > 500) return fail('bad-reply')
    // A public reply must not identify or expose the customer: no email addresses, phone numbers or full postcodes.
    if (PERSONAL_DETAILS.some(re => re.test(text))) return fail('personal-details')
    const first = !s.businessReply
    await db.update(jobSignoff).set({ businessReply: text, businessReplyAt: new Date() }).where(mine)
    if (s.customerEmail && s.customerToken) {
      const business = await businessViewFor(userId)
      await sendEmail({ to: s.customerEmail, ...signoffReplyEmail({ businessName: business?.name ?? 'The business', title: s.title, reply: text, first }, link(`/lock/${id}?t=${s.customerToken}`), link) })
    }
    return { ok: true }
  }

  if (action === 'feedback') {
    if (!s.completedOn) return fail('not-finished')
    const tags = pickTags(body?.tags, BUSINESS_TAGS)
    const note = clean(body?.note, 1000)
    await db.update(jobSignoff).set({ businessFeedbackTags: tags, businessFeedbackNote: note || null }).where(mine)
    return { ok: true }
  }

  return fail('bad-action')
}

// ---------- The customer's side ----------

/**
 * The customer asks for their link (to lock the scope, or to sign off). It goes only to the address entered. Once
 * a customer has locked the scope, the record is theirs: only the same address can get a new link.
 */
export async function requestSignoff(body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const email = clean(body?.email, 254).toLowerCase()
  if (!ID.test(id)) return fail('not-found')
  if (!EMAIL.test(email)) return fail('bad-email')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  if (!s) return fail('not-found')
  if (s.signedAt) return fail('already-signed')
  // The first address to ask for a link holds the customer slot, so a later request (from anyone who has the record's
  // ID) can't replace the real customer and their link. A mistyped address is fixed by the business withdrawing the
  // record and sending a new one.
  const taken = s.lockedAt ? 'locked-by-another' : 'claimed-by-another'
  if (s.customerEmail && s.customerEmail !== email) return fail(taken)
  const owner = await ownerOf(s.tradeUserId)
  // A business can't lock or sign off its own work, including from an alias of its own address.
  if (owner && sameOwner(owner.email, email)) return fail('own-email')
  const token = newToken()
  const [updated] = await db
    .update(jobSignoff)
    .set({ customerEmail: email, customerToken: token, tokenSentAt: new Date() })
    .where(and(eq(jobSignoff.id, id), isNull(jobSignoff.signedAt), s.customerEmail ? eq(jobSignoff.customerEmail, email) : isNull(jobSignoff.customerEmail)))
    .returning({ id: jobSignoff.id })
  if (!updated) return fail(taken)
  const business = await businessViewFor(s.tradeUserId)
  const purpose = s.completedOn ? 'sign-off' : 'lock'
  await sendEmail({ to: email, ...signoffConfirmEmail({ businessName: business?.name ?? 'The business', title: s.title, completedOn: s.completedOn, purpose }, link(`/lock/${id}?t=${token}`), link) })
  return { ok: true }
}

/** Whether a customer link's token is right for this record. */
export async function tokenMatches(id: string, token: string) {
  if (!ID.test(id) || !TOKEN.test(token)) return false
  const [s] = await db.select({ token: jobSignoff.customerToken }).from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  return Boolean(s?.token && s.token === token)
}

/** "Lock this scope": fixes the agreed scope, price, dates and warranty before work starts. */
export async function lockScope(token: string, link: (path: string) => string): Promise<{ ok: true; id: string } | Fail> {
  if (!TOKEN.test(token)) return fail('expired')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.customerToken, token)).limit(1)
  if (!s || !linkFresh(s.tokenSentAt)) return fail('expired')
  if (s.lockedAt) return fail('already-locked')
  if (s.completedOn) return fail('already-finished')
  const [done] = await db
    .update(jobSignoff)
    .set({ lockedAt: new Date() })
    .where(and(eq(jobSignoff.customerToken, token), isNull(jobSignoff.lockedAt), isNull(jobSignoff.completedOn)))
    .returning({ id: jobSignoff.id })
  if (!done) return fail('expired')
  const owner = await ownerOf(s.tradeUserId)
  if (owner) await sendEmail({ to: owner.email, ...signoffLockedEmail(owner, { title: s.title }, link) })
  return { ok: true, id: done.id }
}

/** The sign-off, with the customer's two answers, their choice to publish, and optional private feedback. */
export async function signOff(token: string, body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true; id: string } | Fail> {
  if (!TOKEN.test(token)) return fail('expired')
  if (typeof body?.priceKept !== 'boolean' || typeof body?.promiseKept !== 'boolean') return fail('answers-needed')
  const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.customerToken, token)).limit(1)
  if (!s || !linkFresh(s.tokenSentAt)) return fail('expired')
  if (s.signedAt) return fail('already-signed')
  if (!s.completedOn) return fail('not-finished')
  const [done] = await db
    .update(jobSignoff)
    .set({
      signedAt: new Date(),
      // Without an agreed price, "the price stayed as agreed" can't be answered either way.
      priceKept: s.pricePence === null ? null : body.priceKept,
      promiseKept: body.promiseKept,
      isPublic: body.publish === true,
      customerFeedbackTags: pickTags(body.tags, CUSTOMER_TAGS),
      customerFeedbackNote: clean(body.note, 1000) || null,
    })
    .where(and(eq(jobSignoff.customerToken, token), isNull(jobSignoff.signedAt), isNotNull(jobSignoff.completedOn)))
    .returning({ id: jobSignoff.id })
  if (!done) return fail('expired')
  const owner = await ownerOf(s.tradeUserId)
  if (owner) await sendEmail({ to: owner.email, ...signoffSignedEmail(owner, { title: s.title, promiseKept: body.promiseKept }, link) })
  refreshReceipt(done.id)
  sendHandover(s)
  if (body.publish === true) announceRecord(s.tradeUserId)
  return { ok: true, id: done.id }
}

/** The customer's handover pack (lib/handover.ts), after the response so signing off never waits for it. */
function sendHandover(s: typeof jobSignoff.$inferSelect) {
  if (!s.customerEmail) return
  const email = s.customerEmail
  after(async () => {
    const business = await businessViewFor(s.tradeUserId)
    const pack = handoverFor(s)
    await sendEmail({ to: email, ...handoverEmail({ businessName: business?.name ?? 'The business', title: s.title, completedOn: s.completedOn }, pack, receiptUrl(s.id), path => `${ISSUER}${path}`) })
  })
}

/** Issues or reissues the job's signed receipt (lib/receipts.ts) after the response, from its current state. */
function refreshReceipt(id: string) {
  after(() => issueReceipt(id).then(() => undefined))
}

const partsText = (value: unknown) => {
  const text = clean(value, 300).replace(/\s+/g, ' ')
  return text && !PERSONAL_DETAILS.some(re => re.test(text)) ? text : null
}

/**
 * A newly public work record changes the business's public record and its company check page: tell IndexNow, after
 * the response so the customer never waits for it.
 */
function announceRecord(tradeUserId: string) {
  after(async () => {
    const [account] = await db.select({ companyNumber: tradeAccount.companyNumber }).from(tradeAccount).where(eq(tradeAccount.userId, tradeUserId)).limit(1)
    await pingIndexNow([`/r/${publicIdFor(tradeUserId)}`, account?.companyNumber ? `/check/${account.companyNumber}` : null])
  })
}

/** During the warranty, the signed-off customer reports a problem from their link. The business is emailed. */
/** The signed-off customer publishes or stops publishing their anonymised record, from their own link. */
export async function setPublished(token: string, publish: unknown): Promise<{ ok: true } | Fail> {
  if (!TOKEN.test(token)) return fail('expired')
  if (typeof publish !== 'boolean') return fail('bad-action')
  const [done] = await db
    .update(jobSignoff)
    .set({ isPublic: publish })
    .where(and(eq(jobSignoff.customerToken, token), isNotNull(jobSignoff.signedAt)))
    .returning({ id: jobSignoff.id, tradeUserId: jobSignoff.tradeUserId })
  // Published or withdrawn, the public pages change either way.
  if (done) announceRecord(done.tradeUserId)
  return done ? { ok: true } : fail('expired')
}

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
  // The "no problem already open" check is repeated in the update, so two reports at once can't both be recorded.
  const [reported] = await db
    .update(jobSignoff)
    .set({ problemAt: new Date(), problemNote: note, putRightAt: null, events: appendEvent('problem') })
    .where(and(eq(jobSignoff.id, s.id), or(isNull(jobSignoff.problemAt), isNotNull(jobSignoff.putRightAt))))
    .returning({ id: jobSignoff.id })
  if (!reported) return fail('already-open')
  refreshReceipt(s.id)
  const owner = await ownerOf(s.tradeUserId)
  if (owner) await sendEmail({ to: owner.email, ...signoffProblemEmail(owner, { title: s.title, note, customerEmail: s.customerEmail ?? '' }, link) })
  return { ok: true }
}

export type SignoffView = NonNullable<Awaited<ReturnType<typeof signoffView>>>

/** What /lock/<id> shows: the job, the business and its checks, and the trail. Never emails or private feedback. */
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
    stage: stageOf(s),
    postcodeArea: s.postcodeArea,
    startOn: s.startOn,
    targetOn: s.targetOn,
    completedOn: s.completedOn,
    pricePence: s.pricePence,
    materialsPence: s.materialsPence,
    materialsAtCost: s.materialsAtCost,
    warrantyMonths: s.warrantyMonths,
    warrantyUntil: warrantyUntil(s.completedOn, s.warrantyMonths),
    lockedAt: s.lockedAt?.toISOString() ?? null,
    signedAt: s.signedAt?.toISOString() ?? null,
    priceKept: s.priceKept,
    promiseKept: s.promiseKept,
    isPublic: s.isPublic,
    problemAt: s.problemAt?.toISOString() ?? null,
    putRightAt: s.putRightAt?.toISOString() ?? null,
    events: (s.events ?? []).filter(e => (e.type === 'problem' || e.type === 'put-right') && typeof e.at === 'string'),
    createdAt: s.createdAt.toISOString(),
    business,
  }
}

// ---------- Public, anonymised work records ----------

export type WorkRecord = {
  title: string
  trade: string
  area: string | null
  month: string
  outcome: 'kept' | 'resolved' | 'open' | 'not-as-agreed'
  priceKept: boolean | null
  warrantyMonths: number
  businessName: string
  recordId: string
  /** The job's signed receipt is at /receipt/<receiptId> (lib/receipts.ts). */
  receiptId: string
  companyNumber: string | null
  /** The business's public reply, if it posted one. */
  reply: { text: string; month: string } | null
}

/**
 * Signed-off records the customer chose to publish, from listed businesses only (ID and insurance checked), so a
 * record can't be posted about an unchecked business. No names, emails, addresses or notes: just the job title,
 * trade, postcode district, month and outcome.
 */
export async function workRecords(opts: { companyNumber?: string; recordId?: string; limit?: number } = {}): Promise<WorkRecord[]> {
  const listed = await openTrades()
  const byPublicId = new Map(listed.map(t => [t.id, t]))
  const accounts = await db
    .select({ userId: tradeAccount.userId, companyNumber: tradeAccount.companyNumber, companyBlocked: tradeAccount.companyBlocked })
    .from(tradeAccount)
    .where(opts.companyNumber ? eq(tradeAccount.companyNumber, opts.companyNumber) : isNotNull(tradeAccount.userId))
  const eligible = accounts
    .map(a => ({ ...a, trade: byPublicId.get(publicIdFor(a.userId)) }))
    .filter((a): a is typeof a & { trade: NonNullable<typeof a.trade> } => Boolean(a.trade) && !(opts.companyNumber && a.companyBlocked) && (!opts.recordId || a.trade?.id === opts.recordId))
  if (!eligible.length) return []
  const byUser = new Map(eligible.map(a => [a.userId, a]))
  const rows = await db
    .select()
    .from(jobSignoff)
    .where(and(inArray(jobSignoff.tradeUserId, [...byUser.keys()]), isNotNull(jobSignoff.signedAt), eq(jobSignoff.isPublic, true)))
    .orderBy(desc(jobSignoff.signedAt))
    .limit(Math.min(opts.limit ?? 12, 50))
  return rows.map(s => {
    const a = byUser.get(s.tradeUserId)!
    const outcome: WorkRecord['outcome'] =
      s.problemAt && !s.putRightAt ? 'open' : s.putRightAt ? 'resolved' : s.promiseKept && s.priceKept !== false ? 'kept' : 'not-as-agreed'
    return {
      title: s.title,
      trade: s.tradeCategory ?? a.trade.trade,
      area: s.postcodeArea,
      month: s.signedAt!.toISOString().slice(0, 7),
      outcome,
      priceKept: s.priceKept,
      warrantyMonths: s.warrantyMonths,
      businessName: a.trade.businessName,
      recordId: a.trade.id,
      receiptId: s.id,
      companyNumber: a.companyBlocked ? null : a.companyNumber,
      reply: s.businessReply ? { text: s.businessReply, month: (s.businessReplyAt ?? s.signedAt!).toISOString().slice(0, 7) } : null,
    }
  })
}
