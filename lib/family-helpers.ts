import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { familyHelper, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { helperAcceptedEmail, helperInviteEmail } from '@/lib/email-templates'
import { customerBriefs } from '@/lib/matching'

// Family helpers: a homeowner invites someone (often a son or daughter) to follow their jobs. The rules:
// - Only the homeowner can invite, and only by email. The invite becomes active when the person signed in with
//   that exact email opens the emailed link, so a forwarded link is useless to anyone else.
// - Helpers can only look. Every action on a job still needs the homeowner's own session (app/api/briefs).
// - Either side can remove the link at any time; deleting either account removes it (lib/auth.ts).

const MAX_HELPERS = 3
const INVITE_DAYS = 14
const DAY = 86_400_000

const hash = (token: string) => createHash('sha256').update(token).digest('base64url')
export const normaliseEmail = (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : '')
const looksLikeEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

type Result<T = null> = { ok: true; value: T } | { ok: false; reason: string }

/** The helpers this person invited, and the homeowners they help. */
export async function helpersOverview(userId: string) {
  const [mine, helping] = await Promise.all([
    db
      .select({ id: familyHelper.id, email: familyHelper.helperEmail, status: familyHelper.status, createdAt: familyHelper.createdAt, acceptedAt: familyHelper.acceptedAt })
      .from(familyHelper)
      .where(eq(familyHelper.userId, userId)),
    db
      .select({ id: familyHelper.id, name: user.name, email: user.email, acceptedAt: familyHelper.acceptedAt })
      .from(familyHelper)
      .innerJoin(user, eq(user.id, familyHelper.userId))
      .where(and(eq(familyHelper.helperUserId, userId), eq(familyHelper.status, 'active'))),
  ])
  return {
    helpers: mine.map(h => ({
      id: h.id,
      email: h.email,
      status: h.status === 'active' ? 'active' : Date.now() - h.createdAt.getTime() > INVITE_DAYS * DAY ? 'expired' : 'invited',
      since: (h.acceptedAt ?? h.createdAt).toISOString(),
    })),
    helping: helping.map(h => ({ id: h.id, name: h.name, email: h.email, since: h.acceptedAt?.toISOString() ?? null })),
  }
}

/** The homeowner invites a helper. Re-inviting the same email sends a fresh link (the old one stops working). */
export async function inviteHelper(owner: { id: string; name: string; email: string }, rawEmail: unknown, link: (path: string) => string): Promise<Result> {
  const email = normaliseEmail(rawEmail)
  if (!looksLikeEmail(email)) return { ok: false, reason: 'bad-email' }
  if (email === normaliseEmail(owner.email)) return { ok: false, reason: 'self' }

  const token = randomBytes(32).toString('base64url')
  // One homeowner's invites run one at a time (a lock held until the transaction ends), so two sent at the same
  // moment can't both pass the MAX_HELPERS check.
  const refused = await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`family-helper:${owner.id}`}))`)
    const existing = await tx.select({ id: familyHelper.id, email: familyHelper.helperEmail, status: familyHelper.status }).from(familyHelper).where(eq(familyHelper.userId, owner.id))
    const same = existing.find(h => h.email === email)
    if (same?.status === 'active') return 'already-helper' as const
    if (!same && existing.length >= MAX_HELPERS) return 'too-many' as const
    if (same) await tx.update(familyHelper).set({ tokenHash: hash(token), createdAt: new Date() }).where(eq(familyHelper.id, same.id))
    else await tx.insert(familyHelper).values({ userId: owner.id, helperEmail: email, tokenHash: hash(token) })
    return null
  })
  if (refused) return { ok: false, reason: refused }
  await sendEmail({ to: email, ...helperInviteEmail({ name: owner.name, email: owner.email }, link(`/account?helper=${token}#helpers`), link) })
  return { ok: true, value: null }
}

/** The invited person accepts, signed in with the invited email. */
export async function acceptHelper(helper: { id: string; email: string }, rawToken: unknown, link: (path: string) => string): Promise<Result<{ name: string }>> {
  if (typeof rawToken !== 'string' || rawToken.length < 20 || rawToken.length > 100) return { ok: false, reason: 'bad-link' }
  const [invite] = await db.select().from(familyHelper).where(eq(familyHelper.tokenHash, hash(rawToken))).limit(1)
  if (!invite || invite.status !== 'invited') return { ok: false, reason: 'bad-link' }
  if (Date.now() - invite.createdAt.getTime() > INVITE_DAYS * DAY) return { ok: false, reason: 'expired' }
  if (invite.helperEmail !== normaliseEmail(helper.email)) return { ok: false, reason: 'wrong-account' }
  if (invite.userId === helper.id) return { ok: false, reason: 'self' }

  const [accepted] = await db
    .update(familyHelper)
    // A fresh random hash, so the emailed link can't be used again.
    .set({ status: 'active', helperUserId: helper.id, acceptedAt: new Date(), tokenHash: hash(randomBytes(32).toString('base64url')) })
    .where(and(eq(familyHelper.id, invite.id), eq(familyHelper.status, 'invited')))
    .returning()
  if (!accepted) return { ok: false, reason: 'bad-link' }

  const [owner] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, invite.userId)).limit(1)
  if (owner) await sendEmail({ to: owner.email, ...helperAcceptedEmail({ name: owner.name }, invite.helperEmail, link) })
  return { ok: true, value: { name: owner?.name || owner?.email || 'them' } }
}

/** Either side ends it: the homeowner removes a helper or invite, or the helper stops helping. */
export async function removeHelper(userId: string, id: unknown): Promise<Result> {
  if (!Number.isInteger(id)) return { ok: false, reason: 'not-found' }
  const removed = await db
    .delete(familyHelper)
    .where(and(eq(familyHelper.id, id as number), or(eq(familyHelper.userId, userId), eq(familyHelper.helperUserId, userId))))
    .returning({ id: familyHelper.id })
  return removed.length ? { ok: true, value: null } : { ok: false, reason: 'not-found' }
}

/**
 * The homeowner's jobs, for their active helper only: the same view the homeowner sees, read-only. Null unless
 * this exact link is active and belongs to this helper.
 */
export async function jobsForHelper(helperUserId: string, linkId: unknown) {
  if (!Number.isInteger(linkId)) return null
  const [active] = await db
    .select({ ownerId: familyHelper.userId })
    .from(familyHelper)
    .where(and(eq(familyHelper.id, linkId as number), eq(familyHelper.helperUserId, helperUserId), eq(familyHelper.status, 'active')))
    .limit(1)
  if (!active) return null
  return customerBriefs(active.ownerId)
}

/** For the data export: the helper links on either side, without tokens. */
export async function helpersForExport(userId: string) {
  const overview = await helpersOverview(userId)
  return { yourHelpers: overview.helpers.map(({ email, status, since }) => ({ email, status, since })), youHelp: overview.helping.map(({ name, email, since }) => ({ name, email, since })) }
}
