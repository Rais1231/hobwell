import 'server-only'
import { and, desc, eq, gte, inArray, isNull } from 'drizzle-orm'
import { buildReport } from '@/lib/check/report'
import { CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, quoteFlag, tradeAccount, tradeCredential } from '@/lib/db/schema'
import { credentialState } from '@/lib/matching'
import { uncheckedClaims } from '@/lib/quote-claims'

// Quiet flags on quotes: a customer flags a quote with one tap, the business is never told who, and the flag
// triggers objective re-checks (credentials in date, Companies House standing, claims Hobwell hasn't verified).
// A flag alone never penalises anyone: only failed checks do, through the matching rules that already enforce
// them. Staff see open flags with the check results in the admin page and close them as cleared or upheld.

export const FLAG_REASONS = {
  claim: 'Claims a qualification or insurance I can’t see checked',
  price: 'The price looks wrong or likely to change',
  pressure: 'Pressure to decide fast or pay up front',
  off_platform: 'Asked to deal outside Hobwell or pay cash',
  other: 'Something else doesn’t feel right',
} as const
export type FlagReason = keyof typeof FLAG_REASONS
export const isFlagReason = (value: unknown): value is FlagReason => typeof value === 'string' && value in FLAG_REASONS

type Checks = { unchecked: string[]; expired: string[]; company: { number: string; status: string | null; standing: string | null } | null; checkedAt: string }

async function runChecks(tradeUserId: string, message: string | null, companyNumber: string | null): Promise<Checks> {
  const creds = await db.select().from(tradeCredential).where(eq(tradeCredential.userId, tradeUserId))
  const verified = new Set(creds.filter(c => credentialState(c) === 'verified').map(c => c.type))
  const expired = creds.filter(c => credentialState(c) === 'expired').map(c => CREDENTIALS[c.type as CredentialType]?.short ?? c.type)
  let company: Checks['company'] = null
  if (companyNumber) {
    const report = await buildReport(companyNumber).catch(() => null)
    company = report?.ok
      ? { number: companyNumber, status: report.report.profile.company_status ?? null, standing: report.report.band ?? null }
      : { number: companyNumber, status: null, standing: null }
  }
  return { unchecked: uncheckedClaims(message, verified), expired, company, checkedAt: new Date().toISOString() }
}

/** The customer flags one of their own quotes. Once per quote; flagging again keeps the first reason. */
export async function flagQuote(customerId: string, matchId: number, reason: unknown, note: unknown) {
  if (!isFlagReason(reason)) return { ok: false as const, reason: 'bad-reason' }
  if (note !== undefined && note !== null && typeof note !== 'string') return { ok: false as const, reason: 'bad-note' }
  const [row] = await db
    .select({ match: briefMatch, companyNumber: tradeAccount.companyNumber })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .where(and(eq(briefMatch.id, matchId), eq(jobBrief.userId, customerId)))
    .limit(1)
  if (!row || !row.match.quotePence) return { ok: false as const, reason: 'not-found' }
  const checks = await runChecks(row.match.tradeUserId, `${row.match.quoteMessage ?? ''}\n${row.match.quoteAvailability ?? ''}`, row.companyNumber)
  await db
    .insert(quoteFlag)
    .values({
      matchId,
      customerId,
      tradeUserId: row.match.tradeUserId,
      reason,
      note: typeof note === 'string' ? note.trim().slice(0, 300) || null : null,
      checks,
    })
    .onConflictDoNothing({ target: [quoteFlag.matchId, quoteFlag.customerId] })
  return { ok: true as const }
}

/** The customer's own flags on these quotes, so the page can show "You flagged this". */
export async function myFlags(customerId: string, matchIds: number[]) {
  if (!matchIds.length) return new Map<number, FlagReason>()
  const rows = await db.select({ matchId: quoteFlag.matchId, reason: quoteFlag.reason }).from(quoteFlag).where(and(eq(quoteFlag.customerId, customerId), inArray(quoteFlag.matchId, matchIds)))
  return new Map(rows.map(r => [r.matchId, r.reason as FlagReason]))
}

const NINETY_DAYS = 90 * 86_400_000

/** Staff: open flags, newest first, with the checks and how many different customers flagged that business lately. */
export async function openFlags() {
  const rows = await db
    .select({ flag: quoteFlag, businessName: tradeAccount.businessName, ref: jobBrief.ref, pence: briefMatch.quotePence, status: briefMatch.status })
    .from(quoteFlag)
    .innerJoin(briefMatch, eq(briefMatch.id, quoteFlag.matchId))
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(tradeAccount, eq(tradeAccount.userId, quoteFlag.tradeUserId))
    .where(isNull(quoteFlag.resolvedAt))
    .orderBy(desc(quoteFlag.createdAt))
    .limit(100)
  const tradeIds = [...new Set(rows.map(r => r.flag.tradeUserId))]
  const recent = tradeIds.length
    ? await db
        .select({ tradeUserId: quoteFlag.tradeUserId, customerId: quoteFlag.customerId })
        .from(quoteFlag)
        .where(and(inArray(quoteFlag.tradeUserId, tradeIds), gte(quoteFlag.createdAt, new Date(Date.now() - NINETY_DAYS))))
    : []
  const customersPerTrade = new Map<string, Set<string>>()
  for (const r of recent) customersPerTrade.set(r.tradeUserId, (customersPerTrade.get(r.tradeUserId) ?? new Set()).add(r.customerId))
  return rows.map(r => ({
    id: r.flag.id,
    ref: r.ref,
    businessName: r.businessName,
    pence: r.pence,
    matchStatus: r.status,
    reason: r.flag.reason as FlagReason,
    reasonLabel: FLAG_REASONS[r.flag.reason as FlagReason] ?? r.flag.reason,
    note: r.flag.note,
    checks: r.flag.checks as Checks,
    flaggedBy90d: customersPerTrade.get(r.flag.tradeUserId)?.size ?? 1,
    createdAt: r.flag.createdAt,
  }))
}

export async function resolveFlag(id: unknown, resolution: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return false
  if (resolution !== 'cleared' && resolution !== 'upheld') return false
  const [row] = await db
    .update(quoteFlag)
    .set({ resolution, resolvedAt: new Date() })
    .where(and(eq(quoteFlag.id, id), isNull(quoteFlag.resolvedAt)))
    .returning({ id: quoteFlag.id })
  return Boolean(row)
}
