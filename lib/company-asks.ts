import 'server-only'
import { desc, eq, inArray, sql } from 'drizzle-orm'
import { getProfile, normaliseNumber } from '@/lib/check/companies-house'
import { niceName } from '@/lib/check/public-report'
import { db } from '@/lib/db'
import { companyAsk, tradeAccount, tradeOutreach } from '@/lib/db/schema'
import { recordIdForCompany } from '@/lib/open-standard'

// "Ask them to get checked" on a company check (public/hobwell/check.html). The homeowner sends the message from
// their own phone; this only counts that they did, so staff can see which companies customers want checked, and the
// company sees how many asked when it opens the link. Never who asked, or how.

export async function recordAsk(raw: unknown) {
  const number = typeof raw === 'string' ? normaliseNumber(raw.slice(0, 20)) : null
  if (!number) return false
  // Already checked on Hobwell: nothing to ask for.
  if (await recordIdForCompany(number).catch(() => null)) return false
  const [existing] = await db.select({ n: companyAsk.companyNumber }).from(companyAsk).where(eq(companyAsk.companyNumber, number)).limit(1)
  if (existing) {
    await db.update(companyAsk).set({ asks: sql`${companyAsk.asks} + 1`, lastAskedAt: new Date() }).where(eq(companyAsk.companyNumber, number))
    return true
  }
  // First ask: the name comes from the register, never from the browser.
  const profile = await getProfile(number).catch(() => null)
  if (!profile?.ok) return false
  await db
    .insert(companyAsk)
    .values({ companyNumber: number, name: niceName(profile.data.company_name), asks: 1 })
    .onConflictDoUpdate({ target: companyAsk.companyNumber, set: { asks: sql`${companyAsk.asks} + 1`, lastAskedAt: new Date() } })
  return true
}

export async function askCount(raw: unknown) {
  const number = typeof raw === 'string' ? normaliseNumber(raw.slice(0, 20)) : null
  if (!number) return 0
  const [row] = await db.select({ asks: companyAsk.asks }).from(companyAsk).where(eq(companyAsk.companyNumber, number)).limit(1)
  return row?.asks ?? 0
}

/** For staff: the most-asked companies, with whether each has joined or is already on the outreach list. */
export async function mostAsked(limit = 30) {
  const rows = await db.select().from(companyAsk).orderBy(desc(companyAsk.asks), desc(companyAsk.lastAskedAt)).limit(limit)
  if (!rows.length) return []
  const numbers = rows.map(r => r.companyNumber)
  const [joined, outreach] = await Promise.all([
    db.select({ n: tradeAccount.companyNumber }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, numbers)),
    db.select({ n: tradeOutreach.companyNumber }).from(tradeOutreach).where(inArray(tradeOutreach.companyNumber, numbers)),
  ])
  const joinedSet = new Set(joined.map(j => j.n))
  const outreachSet = new Set(outreach.map(o => o.n))
  return rows.map(r => ({ number: r.companyNumber, name: r.name, asks: r.asks, lastAskedAt: r.lastAskedAt.toISOString(), joined: joinedSet.has(r.companyNumber), onOutreach: outreachSet.has(r.companyNumber) }))
}
