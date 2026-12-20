import 'server-only'
import { and, count, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobBrief, tradeAccount, tradeCredential } from '@/lib/db/schema'
import { credentialState } from '@/lib/matching'
import { isPublicId, publicIdFor } from '@/lib/open-standard'

// "Pass this job on" (/pass/<public id>). A tradesperson who's fully booked, or asked for work outside their trade,
// gives the customer their personal link instead of a "sorry, can't help". It opens a fresh brief, with a note
// saying who passed it on, and the brief remembers the referrer (job_brief.referred_by).
//
// The link only works for a business whose ID Hobwell has verified, and whose company isn't blocked. The referrer
// only ever sees how many jobs they've passed on, never who the customers are or what they asked for.

export type Referrer = { userId: string; name: string; trade: string }

const CACHE_MS = 5 * 60 * 1000
let directory: { at: number; byId: Map<string, Referrer> } | null = null

/** Every business that can pass jobs on, by public ID. Rebuilt every few minutes; small enough to hold in memory. */
async function referrers() {
  if (directory && Date.now() - directory.at < CACHE_MS) return directory.byId
  const [accounts, identities] = await Promise.all([
    db.select({ userId: tradeAccount.userId, name: tradeAccount.businessName, trade: tradeAccount.trade, blocked: tradeAccount.companyBlocked }).from(tradeAccount),
    db.select().from(tradeCredential).where(eq(tradeCredential.type, 'identity')),
  ])
  const verified = new Set(identities.filter(c => credentialState(c) === 'verified').map(c => c.userId))
  const byId = new Map<string, Referrer>()
  for (const a of accounts) if (verified.has(a.userId) && !a.blocked) byId.set(publicIdFor(a.userId), { userId: a.userId, name: a.name, trade: a.trade })
  directory = { at: Date.now(), byId }
  return byId
}

export async function referrerFor(id: unknown): Promise<Referrer | null> {
  if (typeof id !== 'string' || !isPublicId(id)) return null
  return (await referrers()).get(id) ?? null
}

/**
 * Marks a just-created brief as passed on by this business. Never the customer's own business, never overwrites an
 * earlier referrer. Failures are logged and ignored: the brief itself has already been sent.
 */
export async function recordReferral(customerId: string, briefRef: string, referrerId: unknown) {
  try {
    const referrer = await referrerFor(referrerId)
    if (!referrer || referrer.userId === customerId) return
    await db.update(jobBrief).set({ referredBy: referrer.userId }).where(and(eq(jobBrief.ref, briefRef), eq(jobBrief.userId, customerId)))
  } catch (error) {
    console.warn('[pass-on] referral not recorded:', error instanceof Error ? error.message : error)
  }
}

/** How many briefs this business has passed on to Hobwell. Shown on its dashboard; fails soft to null. */
export async function passedOnCount(userId: string) {
  try {
    const [row] = await db.select({ n: count() }).from(jobBrief).where(eq(jobBrief.referredBy, userId))
    return row?.n ?? 0
  } catch {
    return null
  }
}
