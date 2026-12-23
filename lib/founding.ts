import 'server-only'
import { and, count, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { foundingKey, foundingTrade, matchFee, tradeAccount, tradeCredential } from '@/lib/db/schema'
import type { Fee } from '@/lib/match-fees'
import { stripe } from '@/lib/stripe'

// Founding trades: the first FOUNDING_PLACES businesses pay no match fee on their first FOUNDING_FREE_JOBS jobs.
//
// A place is taken at the first match fee it would waive, inside one lock, so the count can't be overrun. It's one
// per real business, not per account: the card's Stripe fingerprint (the same physical card gives the same
// fingerprint on every account), the phone number, the company number and the verified insurance policy are each
// recorded, and an account sharing any of them with an existing founding trade doesn't get a place. A card
// fingerprint is required, so without one (or if Stripe can't be reached) the fee is simply charged as normal.
// Every account also needs a staff-checked ID and insurance before it gets any job at all (lib/matching.ts).
//
// A waived job that's refunded (the customer never replied) is handed back, so a free job is only used up by a
// customer actually choosing the business. Test-mode fees use their own places and keys, so testing never touches
// the live offer.

export const FOUNDING_PLACES = 20
export const FOUNDING_FREE_JOBS = 3

const mode = (livemode: boolean) => (livemode ? 'live' : 'test')

const phoneKey = (phone: string | null) => {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length < 10) return null
  return digits.startsWith('0') ? `44${digits.slice(1)}` : digits.startsWith('440') ? `44${digits.slice(3)}` : digits
}
const refKey = (value: string | null) => {
  const cleaned = (value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return cleaned.length >= 4 ? cleaned : null
}

/** The fee's card fingerprint from Stripe, or null when it can't be read (which means no founding waiver). */
async function cardFingerprint(paymentMethodId: string | null) {
  const client = stripe()
  if (!client || !paymentMethodId) return null
  try {
    const method = await client.paymentMethods.retrieve(paymentMethodId)
    return method.card?.fingerprint ?? null
  } catch (error) {
    console.warn('[founding] could not read card fingerprint:', error instanceof Error ? error.message : error)
    return null
  }
}

/** Everything that identifies this business for the one-place-per-business rule, namespaced by Stripe mode. */
async function businessKeys(userId: string, livemode: boolean, fingerprint: string) {
  const m = mode(livemode)
  const [account] = await db.select({ phone: tradeAccount.phone, companyNumber: tradeAccount.companyNumber }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  const [insurance] = await db
    .select({ reference: tradeCredential.reference })
    .from(tradeCredential)
    .where(and(eq(tradeCredential.userId, userId), eq(tradeCredential.type, 'insurance'), eq(tradeCredential.status, 'verified')))
    .limit(1)
  const phone = phoneKey(account?.phone ?? null)
  const company = refKey(account?.companyNumber ?? null)
  const policy = refKey(insurance?.reference ?? null)
  return [`${m}:card:${fingerprint}`, phone && `${m}:phone:${phone}`, company && `${m}:company:${company}`, policy && `${m}:insurance:${policy}`].filter((k): k is string => Boolean(k))
}

/** Waived founding jobs a business has used (refunded ones are handed back). */
async function usedJobs(userId: string, livemode: boolean, tx: Pick<typeof db, 'select'> = db) {
  const [row] = await tx
    .select({ n: count() })
    .from(matchFee)
    .where(and(eq(matchFee.userId, userId), eq(matchFee.livemode, livemode), eq(matchFee.founding, true), ne(matchFee.status, 'refunded')))
  return row?.n ?? 0
}

/**
 * Waives a fee under the founding offer when the business has (or can now take) a place and a free job left.
 * Only call while holding the fee's "charging" lock, on its first charge attempt and before any credit is applied.
 * Returns the fee as it now stands: amountPence 0 and founding true when waived, otherwise unchanged.
 */
export async function applyFoundingOffer(fee: Fee, paymentMethodId: string | null): Promise<Fee> {
  const realMatch = fee.matchRef.startsWith('match:') || (!fee.livemode && fee.matchRef.startsWith('test-'))
  if (!realMatch || fee.founding || fee.paymentIntentId || fee.creditPence > 0 || fee.amountPence <= 0) return fee

  // Cheap checks first, so businesses past the offer never cost a Stripe call.
  const [member] = await db.select({ id: foundingTrade.id }).from(foundingTrade).where(and(eq(foundingTrade.userId, fee.userId), eq(foundingTrade.livemode, fee.livemode))).limit(1)
  if (member && (await usedJobs(fee.userId, fee.livemode)) >= FOUNDING_FREE_JOBS) return fee
  if (!member) {
    const [{ n }] = await db.select({ n: count() }).from(foundingTrade).where(eq(foundingTrade.livemode, fee.livemode))
    if (n >= FOUNDING_PLACES) return fee
  }
  const fingerprint = member ? null : await cardFingerprint(paymentMethodId)
  if (!member && !fingerprint) return fee
  const keys = member ? [] : await businessKeys(fee.userId, fee.livemode, fingerprint!)

  try {
    return await db.transaction(async tx => {
      // One lock for the whole offer: places, keys and free jobs are decided one fee at a time.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('founding-trades'))`)
      const [already] = await tx.select({ id: foundingTrade.id }).from(foundingTrade).where(and(eq(foundingTrade.userId, fee.userId), eq(foundingTrade.livemode, fee.livemode))).limit(1)
      if (!already) {
        const [{ n }] = await tx.select({ n: count() }).from(foundingTrade).where(eq(foundingTrade.livemode, fee.livemode))
        if (n >= FOUNDING_PLACES || !keys.length) return fee
        const taken = await tx.select({ key: foundingKey.key, userId: foundingKey.userId }).from(foundingKey).where(inArray(foundingKey.key, keys))
        if (taken.some(t => t.userId !== fee.userId)) return fee
        await tx.insert(foundingTrade).values({ userId: fee.userId, livemode: fee.livemode })
        await tx.insert(foundingKey).values(keys.map(key => ({ key, userId: fee.userId }))).onConflictDoNothing()
      }
      if ((await usedJobs(fee.userId, fee.livemode, tx)) >= FOUNDING_FREE_JOBS) return fee
      const [waived] = await tx
        .update(matchFee)
        .set({ founding: true, amountPence: 0, updatedAt: new Date() })
        .where(and(eq(matchFee.id, fee.id), eq(matchFee.status, 'charging'), eq(matchFee.creditPence, 0), eq(matchFee.founding, false), isNull(matchFee.paymentIntentId)))
        .returning()
      return waived ?? fee
    })
  } catch (error) {
    // The offer never blocks a match: if it can't be decided, the fee is charged as normal.
    console.warn('[founding] offer not applied:', error instanceof Error ? error.message : error)
    return fee
  }
}

export type FoundingStatus = { member: boolean; freeJobsLeft: number; placesLeft: number; places: number; freeJobs: number }

/** For the dashboard and the trades pages. Fails soft to null. */
export async function foundingStatus(userId: string | null, livemode: boolean): Promise<FoundingStatus | null> {
  try {
    const [{ n }] = await db.select({ n: count() }).from(foundingTrade).where(eq(foundingTrade.livemode, livemode))
    const [member] = userId ? await db.select({ id: foundingTrade.id }).from(foundingTrade).where(and(eq(foundingTrade.userId, userId), eq(foundingTrade.livemode, livemode))).limit(1) : []
    const used = member && userId ? await usedJobs(userId, livemode) : 0
    return { member: Boolean(member), freeJobsLeft: member ? Math.max(0, FOUNDING_FREE_JOBS - used) : FOUNDING_FREE_JOBS, placesLeft: Math.max(0, FOUNDING_PLACES - n), places: FOUNDING_PLACES, freeJobs: FOUNDING_FREE_JOBS }
  } catch (error) {
    console.warn('[founding] status unavailable:', error instanceof Error ? error.message : error)
    return null
  }
}
