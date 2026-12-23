import 'server-only'
import { and, asc, eq, gt, gte, isNull, like, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch, feeCredit, jobBrief, matchFee } from '@/lib/db/schema'

// Pass-on credit. When a job a business passed on (/pass/<id>, job_brief.referred_by) goes ahead with a different
// business and that business's match fee is paid, the referrer earns half of what was paid, towards its own next
// match fees. Rules that keep it from being farmed:
//   - only real money earns credit: half the amount actually charged, never the part paid with credit
//   - nothing if the referrer won the job itself
//   - at most MONTHLY_CAP credits earned per calendar month
//   - one credit per paid fee (unique source_ref), and it's voided if that fee is refunded
// Credit is spent inside chargeMatchFee's lock, oldest first, with an atomic "only if enough is left" update.

const MONTHLY_CAP = 4
const SHARE = 0.5

type Fee = typeof matchFee.$inferSelect

const matchIdOf = (matchRef: string) => {
  const m = /^match:(\d+)$/.exec(matchRef)
  return m ? Number(m[1]) : null
}

/** Called when a fee becomes paid. Safe to call more than once for the same fee. Never throws. */
export async function awardPassOnCredit(fee: Fee) {
  try {
    if (fee.status !== 'succeeded' || fee.amountPence <= 0) return
    const matchId = matchIdOf(fee.matchRef)
    if (!matchId) return
    const [row] = await db
      .select({ referredBy: jobBrief.referredBy })
      .from(briefMatch)
      .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
      .where(eq(briefMatch.id, matchId))
      .limit(1)
    const referrer = row?.referredBy
    if (!referrer || referrer === fee.userId) return
    const amount = Math.floor(fee.amountPence * SHARE)
    if (amount <= 0) return
    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1))
    // One referrer's credits are awarded one at a time, so fees settling together can't pass MONTHLY_CAP.
    await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`fee-credit:${referrer}`}))`)
      const [earned] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(feeCredit)
        .where(and(eq(feeCredit.userId, referrer), like(feeCredit.sourceRef, 'fee:%'), gte(feeCredit.createdAt, monthStart)))
      if ((earned?.n ?? 0) >= MONTHLY_CAP) return
      await tx.insert(feeCredit).values({ userId: referrer, sourceRef: `fee:${fee.id}`, amountPence: amount, remainingPence: amount, livemode: fee.livemode }).onConflictDoNothing()
    })
  } catch (error) {
    console.warn('[credits] could not award pass-on credit:', error instanceof Error ? error.message : error)
  }
}

/**
 * Applies the business's available credit to a fee that hasn't been charged yet, oldest credit first. Returns the
 * fee as it now stands (amountPence reduced, creditPence set). Only call while holding the fee's "charging" lock.
 */
export async function applyCredit(fee: Fee): Promise<Fee> {
  if (fee.creditPence > 0 || fee.paymentIntentId || fee.amountPence <= 0) return fee
  const credits = await db
    .select()
    .from(feeCredit)
    .where(and(eq(feeCredit.userId, fee.userId), eq(feeCredit.livemode, fee.livemode), isNull(feeCredit.voidedAt), gt(feeCredit.remainingPence, 0)))
    .orderBy(asc(feeCredit.createdAt))
  let used = 0
  for (const c of credits) {
    const need = fee.amountPence - used
    if (need <= 0) break
    const take = Math.min(need, c.remainingPence)
    const [taken] = await db
      .update(feeCredit)
      .set({ remainingPence: sql`${feeCredit.remainingPence} - ${take}` })
      .where(and(eq(feeCredit.id, c.id), gte(feeCredit.remainingPence, take), isNull(feeCredit.voidedAt)))
      .returning({ id: feeCredit.id })
    if (taken) used += take
  }
  if (!used) return fee
  const [updated] = await db
    .update(matchFee)
    .set({ creditPence: used, amountPence: fee.amountPence - used, updatedAt: new Date() })
    .where(and(eq(matchFee.id, fee.id), eq(matchFee.creditPence, 0)))
    .returning()
  return updated ?? fee
}

/**
 * After a fee is refunded: cancels any unspent credit it earned someone else, and gives back the credit that was
 * used to pay it. Safe to call more than once. Never throws.
 */
export async function reverseCreditsFor(fee: Fee) {
  try {
    await db.update(feeCredit).set({ remainingPence: 0, voidedAt: new Date() }).where(and(eq(feeCredit.sourceRef, `fee:${fee.id}`), isNull(feeCredit.voidedAt)))
    if (fee.creditPence > 0) {
      await db
        .insert(feeCredit)
        .values({ userId: fee.userId, sourceRef: `restore:${fee.id}`, amountPence: fee.creditPence, remainingPence: fee.creditPence, livemode: fee.livemode })
        .onConflictDoNothing()
    }
  } catch (error) {
    console.warn('[credits] could not reverse credit:', error instanceof Error ? error.message : error)
  }
}

/** The business's available credit, in pence, for the dashboard. Fails soft to null. */
export async function creditBalance(userId: string, livemode: boolean) {
  try {
    const [row] = await db
      .select({ pence: sql<number>`coalesce(sum(${feeCredit.remainingPence}), 0)::int` })
      .from(feeCredit)
      .where(and(eq(feeCredit.userId, userId), eq(feeCredit.livemode, livemode), isNull(feeCredit.voidedAt)))
    return row?.pence ?? 0
  } catch {
    return null
  }
}
