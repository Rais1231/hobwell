import 'server-only'
import { and, asc, eq, isNotNull, sql } from 'drizzle-orm'
import { getProfile, type CompanyProfile } from '@/lib/check/companies-house'
import { db } from '@/lib/db'
import { tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { companyBlockedEmail, companyRestoredEmail } from '@/lib/email-templates'

// Keeps every limited company on Hobwell in step with the Companies House register. The rule is fixed in code: a
// company the register shows as closed, insolvent or being struck off gets no new jobs and leaves the open directory,
// and it comes back on its own once the register shows it active again. There is no switch for staff to override it.

// Register statuses that mean the company can't be trusted with new work.
const BLOCKING_STATUS: Record<string, string> = {
  dissolved: 'has been dissolved',
  liquidation: 'is in liquidation',
  receivership: 'is in receivership',
  administration: 'is in administration',
  'insolvency-proceedings': 'is in insolvency proceedings',
  'voluntary-arrangement': 'is in a voluntary arrangement with its creditors',
  'converted-closed': 'has been closed',
  closed: 'has been closed',
  removed: 'has been removed from the register',
}
const BLOCKING_DETAIL: Record<string, string> = {
  'active-proposal-to-strike-off': 'is being struck off the register',
}

// Companies House allows 600 requests every 5 minutes. A daily run checks the oldest-checked companies first,
// so with more businesses than this every company is still checked every few days.
const PER_RUN = 200

export type Standing = { blocked: boolean; status: string; reason: string | null }

/** What the register says about a company. A number that isn't on the register at all is blocked too. */
export function standingFrom(profile: CompanyProfile | null): Standing {
  if (!profile) return { blocked: true, status: 'not-found', reason: 'isn’t on the Companies House register' }
  const status = profile.company_status ?? 'unknown'
  const detail = profile.company_status_detail ?? ''
  const reason = BLOCKING_DETAIL[detail] ?? BLOCKING_STATUS[status] ?? null
  return { blocked: Boolean(reason), status: detail ? `${status}:${detail}` : status, reason }
}

/** Reads one company from the register. Null when Companies House couldn't be reached, so nothing changes. */
async function readStanding(number: string): Promise<Standing | null> {
  const result = await getProfile(number)
  if (result.ok) return standingFrom(result.data)
  return result.reason === 'not-found' ? standingFrom(null) : null
}

async function apply(account: { userId: string; companyNumber: string; companyBlocked: boolean; businessName: string }, standing: Standing, link: (path: string) => string) {
  await db
    .update(tradeAccount)
    .set({ companyStatus: standing.status, companyBlocked: standing.blocked, companyCheckedAt: new Date() })
    .where(and(eq(tradeAccount.userId, account.userId), eq(tradeAccount.companyNumber, account.companyNumber)))
  if (standing.blocked === account.companyBlocked) return 'unchanged' as const

  const [person] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, account.userId)).limit(1)
  if (person) {
    const email = standing.blocked
      ? companyBlockedEmail(person, { businessName: account.businessName, companyNumber: account.companyNumber, reason: standing.reason ?? 'isn’t active' }, link)
      : companyRestoredEmail(person, { businessName: account.businessName, companyNumber: account.companyNumber }, link)
    await sendEmail({ to: person.email, ...email })
  }
  return standing.blocked ? ('blocked' as const) : ('restored' as const)
}

/** Checks one business straight away, for example right after it saves a new company number. */
export async function checkCompany(userId: string, link: (path: string) => string) {
  const [account] = await db
    .select({ userId: tradeAccount.userId, companyNumber: tradeAccount.companyNumber, companyBlocked: tradeAccount.companyBlocked, businessName: tradeAccount.businessName })
    .from(tradeAccount)
    .where(eq(tradeAccount.userId, userId))
    .limit(1)
  if (!account?.companyNumber) return null
  const standing = await readStanding(account.companyNumber)
  if (!standing) return null
  await apply({ ...account, companyNumber: account.companyNumber }, standing, link)
  return standing
}

/** Daily: re-reads the companies checked longest ago and blocks or restores them to match the register. */
export async function checkCompanies(link: (path: string) => string) {
  const due = await db
    .select({ userId: tradeAccount.userId, companyNumber: tradeAccount.companyNumber, companyBlocked: tradeAccount.companyBlocked, businessName: tradeAccount.businessName })
    .from(tradeAccount)
    .where(isNotNull(tradeAccount.companyNumber))
    .orderBy(sql`${tradeAccount.companyCheckedAt} asc nulls first`, asc(tradeAccount.userId))
    .limit(PER_RUN)

  const totals = { checked: 0, blocked: 0, restored: 0, unreachable: 0 }
  for (const account of due) {
    const standing = await readStanding(account.companyNumber!)
    if (!standing) {
      totals.unreachable++
      continue
    }
    totals.checked++
    const change = await apply({ ...account, companyNumber: account.companyNumber! }, standing, link)
    if (change === 'blocked') totals.blocked++
    if (change === 'restored') totals.restored++
  }
  return totals
}
