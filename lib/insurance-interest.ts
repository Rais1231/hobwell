import 'server-only'
import { and, between, count, eq, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount, tradeCredential } from '@/lib/db/schema'

// Measuring demand for an insurance partnership before there is one. Checked trades can say "send me a public
// liability quote at renewal"; Hobwell knows each one's renewal date from its verified insurance certificate. Nothing
// is passed to any broker: if a partnership is agreed, trades who asked are told who it is and choose for themselves.
// Hobwell won't sell or advise on insurance (that needs FCA authorisation); a partner broker would do both.

export async function insuranceInterest(userId: string) {
  const [[account], [insurance]] = await Promise.all([
    db.select({ wantedAt: tradeAccount.insuranceQuoteWantedAt }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1),
    db
      .select({ expiresOn: tradeCredential.expiresOn, status: tradeCredential.status })
      .from(tradeCredential)
      .where(and(eq(tradeCredential.userId, userId), eq(tradeCredential.type, 'insurance')))
      .limit(1),
  ])
  if (!account) return null
  return { wanted: Boolean(account.wantedAt), renews: insurance?.status === 'verified' ? insurance.expiresOn : null }
}

export async function setInsuranceInterest(userId: string, wanted: boolean) {
  const [row] = await db
    .update(tradeAccount)
    .set({ insuranceQuoteWantedAt: wanted ? new Date() : null, updatedAt: new Date() })
    .where(eq(tradeAccount.userId, userId))
    .returning({ userId: tradeAccount.userId })
  return Boolean(row)
}

/** For staff, and for a broker conversation: totals only. */
export async function insuranceDemand(now = new Date()) {
  const in60 = new Date(now.getTime() + 60 * 86_400_000).toISOString().slice(0, 10)
  const today = now.toISOString().slice(0, 10)
  const [[wanted], [checked], [renewing]] = await Promise.all([
    db.select({ n: count() }).from(tradeAccount).where(isNotNull(tradeAccount.insuranceQuoteWantedAt)),
    db.select({ n: count() }).from(tradeCredential).where(and(eq(tradeCredential.type, 'insurance'), eq(tradeCredential.status, 'verified'))),
    db
      .select({ n: count() })
      .from(tradeCredential)
      .where(and(eq(tradeCredential.type, 'insurance'), eq(tradeCredential.status, 'verified'), between(tradeCredential.expiresOn, today, in60))),
  ])
  return { wantQuote: wanted?.n ?? 0, checkedPolicies: checked?.n ?? 0, renewingIn60Days: renewing?.n ?? 0 }
}
