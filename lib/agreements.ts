import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { workAgreement } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { agreementConfirmEmail } from '@/lib/email-templates'
import { sameOwner } from '@/lib/mailbox'

// Home work agreements logged on Hobwell (/tools/builder-contract). The record is a plain statement of what both
// sides agreed: the job, price, payment and dates. Each side confirms it from their own inbox, and the record shows
// when. Nothing in it can be changed, so the confirmations always refer to the same terms.
//
// Hobwell never emails anyone who didn't ask: whoever makes the record confirms their own email, then shares the
// private link with the other side, who confirms with theirs. The address of the work is never stored.

export type Role = 'customer' | 'business'
const ROLES: Role[] = ['customer', 'business']
const ID = /^[A-Za-z0-9_-]{16}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const DAY = 86_400_000
const CONFIRM_FOR_DAYS = 14
const newId = () => randomBytes(12).toString('base64url')
const newToken = () => randomBytes(24).toString('base64url')
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')
const pounds = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? Math.round(n * 100) : null
}
const isoDate = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null)

/** A confirm link works for CONFIRM_FOR_DAYS from when it was sent. */
const linkFresh = (sentAt: Date | null) => Boolean(sentAt && sentAt.getTime() > Date.now() - CONFIRM_FOR_DAYS * DAY)

type Fail = { ok: false; reason: string }
const fail = (reason: string): Fail => ({ ok: false, reason })

/** Logs a new agreement and emails its maker a confirmation link. */
export async function createAgreement(body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true; id: string } | Fail> {
  const customerName = clean(body?.customerName, 80)
  const businessName = clean(body?.businessName, 100)
  const scope = clean(body?.scope, 2000)
  const paymentTerms = clean(body?.paymentTerms, 600)
  const pricePence = pounds(body?.price)
  const depositPence = pounds(body?.deposit ?? 0) ?? -1
  const startOn = body?.startOn ? isoDate(body.startOn) : null
  const finishBy = body?.finishBy ? isoDate(body.finishBy) : null
  const guaranteeMonths = Number(body?.guaranteeMonths ?? 0)
  const role = ROLES.find(r => r === body?.role)
  const email = clean(body?.email, 254).toLowerCase()
  if (customerName.length < 2 || businessName.length < 2) return fail('bad-names')
  if (scope.length < 10) return fail('bad-scope')
  if (!pricePence || pricePence < 100) return fail('bad-price')
  if (depositPence < 0 || depositPence > pricePence) return fail('bad-deposit')
  if (startOn && finishBy && finishBy < startOn) return fail('bad-dates')
  if (![0, 3, 6, 12, 24, 60, 120].includes(guaranteeMonths)) return fail('bad-guarantee')
  if (!role) return fail('bad-role')
  if (!EMAIL.test(email)) return fail('bad-email')

  const id = newId()
  const token = newToken()
  await db.insert(workAgreement).values({
    id,
    customerName,
    businessName,
    scope,
    pricePence,
    depositPence,
    paymentTerms,
    startOn,
    finishBy,
    guaranteeMonths,
    materialsIncluded: body?.materialsIncluded !== false,
    includesVat: body?.includesVat !== false,
    createdBy: role,
    ...(role === 'customer' ? { customerEmail: email, customerToken: token, customerTokenSentAt: new Date() } : { businessEmail: email, businessToken: token, businessTokenSentAt: new Date() }),
  })
  await sendEmail({ to: email, ...agreementConfirmEmail({ role, customerName, businessName, scope, pricePence }, link(`/a/${id}?t=${token}`), link(`/a/${id}`), link) })
  return { ok: true, id }
}

/** The other side (or a maker whose link expired) asks to confirm. Their own inbox gets the link. */
export async function requestConfirm(body: Record<string, unknown> | null, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  const id = typeof body?.id === 'string' ? body.id : ''
  const role = ROLES.find(r => r === body?.role)
  const email = clean(body?.email, 254).toLowerCase()
  if (!ID.test(id) || !role) return fail('not-found')
  if (!EMAIL.test(email)) return fail('bad-email')
  const [a] = await db.select().from(workAgreement).where(eq(workAgreement.id, id)).limit(1)
  if (!a) return fail('not-found')
  if (role === 'customer' ? a.customerConfirmedAt : a.businessConfirmedAt) return fail('already-confirmed')
  // Each side belongs to the first email it was given (the maker's from the start). Asking again only resends a
  // fresh link to that address, so someone else with the link can't swap in their own inbox and confirm as them.
  const current = role === 'customer' ? a.customerEmail : a.businessEmail
  if (current && current !== email) return fail('taken')
  // The two sides must be different people.
  const other = role === 'customer' ? a.businessEmail : a.customerEmail
  if (other && sameOwner(other, email)) return fail('same-person')
  const token = newToken()
  const set = role === 'customer' ? { customerEmail: email, customerToken: token, customerTokenSentAt: new Date() } : { businessEmail: email, businessToken: token, businessTokenSentAt: new Date() }
  const confirmedColumn = role === 'customer' ? workAgreement.customerConfirmedAt : workAgreement.businessConfirmedAt
  const emailColumn = role === 'customer' ? workAgreement.customerEmail : workAgreement.businessEmail
  // In the same update, so two people claiming an empty side at once can't both win.
  const [updated] = await db
    .update(workAgreement)
    .set(set)
    .where(and(eq(workAgreement.id, id), isNull(confirmedColumn), current ? eq(emailColumn, current) : isNull(emailColumn)))
    .returning({ id: workAgreement.id })
  if (!updated) return fail('taken')
  await sendEmail({ to: email, ...agreementConfirmEmail({ role, customerName: a.customerName, businessName: a.businessName, scope: a.scope, pricePence: a.pricePence }, link(`/a/${id}?t=${token}`), link(`/a/${id}`), link) })
  return { ok: true }
}

/** Which side a confirmation link is for, so the record page can offer that side the confirm button. */
export async function tokenRole(id: string, token: string): Promise<Role | null> {
  if (!ID.test(id) || !TOKEN.test(token)) return null
  const [a] = await db
    .select({ customerToken: workAgreement.customerToken, customerSentAt: workAgreement.customerTokenSentAt, businessToken: workAgreement.businessToken, businessSentAt: workAgreement.businessTokenSentAt })
    .from(workAgreement)
    .where(eq(workAgreement.id, id))
    .limit(1)
  if (!a) return null
  if (a.customerToken === token) return linkFresh(a.customerSentAt) ? 'customer' : null
  if (a.businessToken === token) return linkFresh(a.businessSentAt) ? 'business' : null
  return null
}

/**
 * Confirms one side. Called by the button on the record page, never by opening the email link, because mail
 * scanners open links automatically and must not be able to agree on anyone's behalf.
 */
export async function verifyConfirm(token: string): Promise<{ id: string; role: Role } | null> {
  if (!TOKEN.test(token)) return null
  for (const role of ROLES) {
    const tokenColumn = role === 'customer' ? workAgreement.customerToken : workAgreement.businessToken
    const confirmedColumn = role === 'customer' ? workAgreement.customerConfirmedAt : workAgreement.businessConfirmedAt
    const sentColumn = role === 'customer' ? workAgreement.customerTokenSentAt : workAgreement.businessTokenSentAt
    const [a] = await db.select({ id: workAgreement.id, sentAt: sentColumn }).from(workAgreement).where(eq(tokenColumn, token)).limit(1)
    if (!a) continue
    if (!linkFresh(a.sentAt)) return null
    const set = role === 'customer' ? { customerConfirmedAt: new Date(), customerToken: null } : { businessConfirmedAt: new Date(), businessToken: null }
    const [done] = await db.update(workAgreement).set(set).where(and(eq(tokenColumn, token), isNull(confirmedColumn))).returning({ id: workAgreement.id })
    return done ? { id: done.id, role } : null
  }
  return null
}

export type AgreementView = NonNullable<Awaited<ReturnType<typeof agreementView>>>

/** What the private record page shows. Never the email addresses. */
export async function agreementView(id: string) {
  if (!ID.test(id)) return null
  const [a] = await db.select().from(workAgreement).where(eq(workAgreement.id, id)).limit(1)
  if (!a) return null
  return {
    id: a.id,
    customerName: a.customerName,
    businessName: a.businessName,
    scope: a.scope,
    pricePence: a.pricePence,
    depositPence: a.depositPence,
    paymentTerms: a.paymentTerms,
    startOn: a.startOn,
    finishBy: a.finishBy,
    guaranteeMonths: a.guaranteeMonths,
    materialsIncluded: a.materialsIncluded,
    includesVat: a.includesVat,
    createdBy: a.createdBy as Role,
    createdAt: a.createdAt.toISOString(),
    customer: { confirmedAt: a.customerConfirmedAt?.toISOString() ?? null, pending: Boolean(a.customerToken) && !a.customerConfirmedAt && linkFresh(a.customerTokenSentAt) },
    business: { confirmedAt: a.businessConfirmedAt?.toISOString() ?? null, pending: Boolean(a.businessToken) && !a.businessConfirmedAt && linkFresh(a.businessTokenSentAt) },
  }
}
