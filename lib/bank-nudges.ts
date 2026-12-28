import 'server-only'
import { and, asc, eq, isNull, lt, notExists, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount, tradeBank, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { bankAttemptEmail, bankInviteEmail } from '@/lib/email-templates'
import { readiness } from '@/lib/matching'

// Getting businesses to add bank details, so homeowners checking before they pay get a match and a deposit check
// receipt (lib/deposit-check.ts). Two emails, nothing more:
//   - when a homeowner tries to check a business's bank details and it hasn't added any: at most one a week. That's
//     the moment it matters, because someone is about to pay them.
//   - a one-off invite to listed, checked businesses that haven't added any, sent once ever (and skipped if they've
//     already had the first email).
// Neither goes while a business has bank details waiting for staff to check.

const DAY = 86_400_000
const PER_RUN = 50
const noBank = () => notExists(db.select({ one: sql`1` }).from(tradeBank).where(eq(tradeBank.userId, tradeAccount.userId)))

async function verifiedPerson(userId: string) {
  const [person] = await db.select({ name: user.name, email: user.email, emailVerified: user.emailVerified }).from(user).where(eq(user.id, userId)).limit(1)
  return person?.email && person.emailVerified ? person : null
}

/** A homeowner just tried to check this business's bank details and it has none: tell it, at most once a week. */
export async function noteBankAttempt(recordId: string, link: (path: string) => string) {
  const claimed = await db
    .update(tradeAccount)
    .set({ bankAskedAt: new Date(), bankInvitedAt: sql`coalesce(${tradeAccount.bankInvitedAt}, now())` })
    .where(and(eq(tradeAccount.publicId, recordId), or(isNull(tradeAccount.bankAskedAt), lt(tradeAccount.bankAskedAt, new Date(Date.now() - 7 * DAY))), noBank()))
    .returning({ userId: tradeAccount.userId, businessName: tradeAccount.businessName })
  const account = claimed[0]
  if (!account) return false
  const person = await verifiedPerson(account.userId)
  if (!person) return false
  return sendEmail({ to: person.email, ...bankAttemptEmail(person, { name: account.businessName }, link) }).catch(() => false)
}

/** Daily: the one-off invite to listed businesses that are checked and haven't added bank details. */
export async function sendBankInvites(link: (path: string) => string) {
  const due = await db
    .select({ userId: tradeAccount.userId, businessName: tradeAccount.businessName })
    .from(tradeAccount)
    .where(and(eq(tradeAccount.openDirectory, true), isNull(tradeAccount.bankInvitedAt), noBank()))
    .orderBy(asc(tradeAccount.createdAt))
    .limit(PER_RUN)
  let sent = 0
  for (const account of due) {
    const state = await readiness(account.userId).catch(() => null)
    if (!state?.ready) continue
    const person = await verifiedPerson(account.userId)
    if (!person) continue
    const delivered = await sendEmail({ to: person.email, ...bankInviteEmail(person, { name: account.businessName }, link) }).catch(() => false)
    if (!delivered) continue
    await db.update(tradeAccount).set({ bankInvitedAt: new Date() }).where(eq(tradeAccount.userId, account.userId))
    sent++
  }
  return sent
}
