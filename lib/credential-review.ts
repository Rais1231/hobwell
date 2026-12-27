import 'server-only'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { BASE_CREDENTIALS, CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, tradeAccount, tradeCredential, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { tradeCheckedEmail } from '@/lib/email-templates'
import { credentialState, retryUnmatched } from '@/lib/matching'

// The Hobwell team's credential review (/admin). The route checks the caller is staff; this does the work.
// Accountancy body checks have their own queue: the body's own directory, a checklist the reviewer must complete
// before verifying, and one-tap reasons for rejecting.

// The extra review point for an ID check when the business gave a company number.
const DIRECTOR_KEY = 'company-director'
const directorItem = (number: string) => ({
  key: DIRECTOR_KEY,
  label: `Their name matches a current director or person with significant control of company ${number} on Companies House (find-and-update.company-information.service.gov.uk/company/${number}/officers)`,
})

/**
 * After a business gives a new company number: its ID check goes back to the queue so the team can confirm the
 * person runs that company. Until then it isn't matched or listed. The updatedAt bump also invalidates any review
 * of the old number already open in the queue.
 */
export async function requireDirectorCheck(userId: string) {
  await db
    .update(tradeCredential)
    .set({ status: 'pending', note: 'Company number changed: confirm they’re a director or PSC of the new company.', updatedAt: new Date() })
    .where(and(eq(tradeCredential.userId, userId), eq(tradeCredential.type, 'identity'), inArray(tradeCredential.status, ['verified', 'pending'])))
}

/** Everything waiting for the team: credentials to check, quotes that had contact details removed, unmatched briefs. */
export async function reviewQueue() {
  const pending = await db
    .select({ credential: tradeCredential, businessName: tradeAccount.businessName, trade: tradeAccount.trade, companyNumber: tradeAccount.companyNumber, name: user.name, email: user.email })
    .from(tradeCredential)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeCredential.userId))
    .innerJoin(user, eq(user.id, tradeCredential.userId))
    .where(eq(tradeCredential.status, 'pending'))
    .orderBy(asc(tradeCredential.updatedAt))
    .limit(100)
  // For each business in the queue, where its ID and insurance checks stand, so a reviewer sees the whole picture.
  const userIds = [...new Set(pending.map(p => p.credential.userId))]
  const base = userIds.length
    ? await db.select().from(tradeCredential).where(and(inArray(tradeCredential.userId, userIds), inArray(tradeCredential.type, BASE_CREDENTIALS)))
    : []
  const baseFor = (userId: string) =>
    Object.fromEntries(
      BASE_CREDENTIALS.map(type => {
        const row = base.find(b => b.userId === userId && b.type === type)
        return [type, row ? credentialState(row) : 'missing']
      }),
    )
  const flagged = await db
    .select({ id: briefMatch.id, businessName: tradeAccount.businessName, ref: jobBrief.ref, message: briefMatch.quoteMessage, quotedAt: briefMatch.quotedAt })
    .from(briefMatch)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(and(eq(briefMatch.quoteFlagged, true), inArray(briefMatch.status, ['quoted', 'chosen', 'lost'])))
    .limit(50)
  const unmatched = await db.select({ ref: jobBrief.ref, service: jobBrief.service, outward: jobBrief.outward, createdAt: jobBrief.createdAt }).from(jobBrief).where(eq(jobBrief.status, 'unmatched')).limit(50)
  return {
    pending: pending.map(({ credential: c, ...who }) => {
      const spec = CREDENTIALS[c.type as CredentialType]
      return {
        id: c.id,
        type: c.type,
        group: c.type === 'accountancy_body' ? 'accountancy' : 'other',
        label: spec?.label ?? c.type,
        // The directory for the body they chose, when bodies keep separate ones.
        register: (c.scheme && spec?.schemeRegisters?.[c.scheme]) || spec?.register || null,
        checklist: [...(spec?.reviewChecklist ?? []), ...(c.type === 'identity' && who.companyNumber ? [directorItem(who.companyNumber)] : [])],
        rejectReasons: spec?.rejectReasons ?? [],
        scheme: c.scheme,
        reference: c.reference,
        expiresOn: c.expiresOn,
        submittedAt: c.updatedAt.toISOString(),
        base: baseFor(c.userId),
        ...who,
      }
    }),
    flagged: flagged.map(f => ({ ...f, quotedAt: f.quotedAt?.toISOString() ?? null })),
    unmatched: unmatched.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })),
  }
}

type Fail = { ok: false; error: string; status: number }

/** Records one reviewer's decision on one pending credential. */
export async function reviewCredential(staffUserId: string, body: Record<string, unknown>, link: (path: string) => string): Promise<{ ok: true } | Fail> {
  if (!Number.isInteger(body.id) || (body.decision !== 'verify' && body.decision !== 'reject')) return { ok: false, error: 'bad-request', status: 400 }
  const id = body.id as number
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : ''
  if (body.decision === 'reject' && note.length < 3) return { ok: false, error: 'note-required', status: 400 }

  // The version the reviewer looked at (the queue's submittedAt). A credential the business edits keeps its id, so
  // without this a number changed after the queue loaded would be verified unseen.
  const reviewedAt = typeof body.reviewedAt === 'string' ? new Date(body.reviewedAt) : null
  if (!reviewedAt || Number.isNaN(reviewedAt.getTime())) return { ok: false, error: 'bad-request', status: 400 }

  const [current] = await db.select({ type: tradeCredential.type }).from(tradeCredential).where(eq(tradeCredential.id, id)).limit(1)
  if (!current) return { ok: false, error: 'not-pending', status: 409 }
  // Checks with a review checklist (accountancy bodies) can only be verified once every item is confirmed. The
  // reviewer may also correct the renewal date to the one the directory shows.
  const spec = CREDENTIALS[current.type as CredentialType]
  let expiresOn: string | undefined
  if (body.decision === 'verify' && spec?.reviewChecklist?.length) {
    const ticked = new Set(Array.isArray(body.checklist) ? body.checklist.filter((k): k is string => typeof k === 'string') : [])
    if (!spec.reviewChecklist.every(item => ticked.has(item.key))) return { ok: false, error: 'checklist-incomplete', status: 400 }
    if (body.expiresOn !== undefined && body.expiresOn !== '') {
      const value = typeof body.expiresOn === 'string' ? body.expiresOn : ''
      const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null
      if (!date || Number.isNaN(date.getTime()) || date.getTime() < Date.now() || date.getTime() > Date.now() + 6 * 365 * 86_400_000) return { ok: false, error: 'bad-expiry', status: 400 }
      expiresOn = value
    }
  }

  // An ID check for a business with a company number also confirms the person runs that company. The number is read
  // now; changing it bumps the ID check's updatedAt, so a number swapped after the queue loaded fails the guard below.
  let confirmNumber: string | null = null
  if (body.decision === 'verify' && current.type === 'identity') {
    const [account] = await db.select({ companyNumber: tradeAccount.companyNumber }).from(tradeAccount).innerJoin(tradeCredential, eq(tradeCredential.userId, tradeAccount.userId)).where(eq(tradeCredential.id, id)).limit(1)
    if (account?.companyNumber) {
      const ticked = Array.isArray(body.checklist) && body.checklist.includes(DIRECTOR_KEY)
      if (!ticked) return { ok: false, error: 'checklist-incomplete', status: 400 }
      confirmNumber = account.companyNumber
    }
  }

  const [updated] = await db
    .update(tradeCredential)
    .set({ status: body.decision === 'verify' ? 'verified' : 'rejected', note: note || null, checkedAt: new Date(), checkedBy: staffUserId, updatedAt: new Date(), ...(expiresOn ? { expiresOn } : {}) })
    .where(and(eq(tradeCredential.id, id), eq(tradeCredential.status, 'pending'), sql`date_trunc('milliseconds', ${tradeCredential.updatedAt}) = ${reviewedAt}`))
    .returning()
  if (!updated) {
    const [now] = await db.select({ status: tradeCredential.status }).from(tradeCredential).where(eq(tradeCredential.id, id)).limit(1)
    return { ok: false, error: now?.status === 'pending' ? 'changed' : 'not-pending', status: 409 }
  }
  if (confirmNumber && updated.status === 'verified') {
    await db.update(tradeAccount).set({ companyConfirmedNumber: confirmNumber }).where(and(eq(tradeAccount.userId, updated.userId), eq(tradeAccount.companyNumber, confirmNumber)))
  }
  if (updated.status === 'verified') {
    await retryUnmatched(link)
    await tellTradeIfFullyChecked(updated.userId, updated.type, link)
  }
  return { ok: true }
}

/** When this verification completes the ID and insurance checks, tells the business and points them to their badge. */
async function tellTradeIfFullyChecked(userId: string, verifiedType: string, link: (path: string) => string) {
  if (!(BASE_CREDENTIALS as readonly string[]).includes(verifiedType)) return
  try {
    const base = await db.select().from(tradeCredential).where(and(eq(tradeCredential.userId, userId), inArray(tradeCredential.type, BASE_CREDENTIALS)))
    if (!BASE_CREDENTIALS.every(type => base.some(row => row.type === type && credentialState(row) === 'verified'))) return
    const [who] = await db
      .select({ name: user.name, email: user.email, businessName: tradeAccount.businessName })
      .from(user)
      .innerJoin(tradeAccount, eq(tradeAccount.userId, user.id))
      .where(eq(user.id, userId))
      .limit(1)
    if (!who?.email) return
    await sendEmail({ to: who.email, ...tradeCheckedEmail({ name: who.name }, { name: who.businessName }, link) })
  } catch (error) {
    // The decision is already saved; a missed email must not undo it or show the reviewer an error.
    console.error('[credential-review] checked email failed', error instanceof Error ? error.message : error)
  }
}
