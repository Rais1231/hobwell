import 'server-only'
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import { desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount, tradeBank } from '@/lib/db/schema'
import { countDaily } from '@/lib/daily-count'

// "Check bank details before you pay": invoice fraud (a fake invoice, or a hacked email changing the account) is one
// of the costliest things that happens to homeowners. A business adds its bank details; staff check them against a
// bank letter or statement; then anyone about to pay can type in the sort code and account number from the invoice
// and see whether they match. Hobwell never holds or moves money, and never stores the full account number: only a
// keyed fingerprint (HMAC, key derived from BETTER_AUTH_SECRET), the sort code, the last 4 digits and the name on the
// account. The public check answers only match / no match, with tight limits so numbers can't be guessed.

export const BANK_STATUSES = ['pending', 'verified', 'rejected'] as const
export type BankStatus = (typeof BANK_STATUSES)[number]

const key = () => {
  const secret = process.env.BETTER_AUTH_SECRET
  return secret ? Buffer.from(hkdfSync('sha256', secret, 'hobwell', 'bank-fingerprint-v1', 32)) : null
}

export function normaliseBank(raw: { sortCode: unknown; account: unknown }) {
  const sortCode = typeof raw.sortCode === 'string' ? raw.sortCode.replace(/[\s-]/g, '') : ''
  const account = typeof raw.account === 'string' ? raw.account.replace(/\s/g, '') : ''
  if (!/^\d{6}$/.test(sortCode) || !/^\d{8}$/.test(account)) return null
  return { sortCode, account }
}

const fingerprint = (k: Buffer, sortCode: string, account: string) => createHmac('sha256', k).update(`${sortCode}:${account}`).digest('base64url')
const sortLabel = (s: string) => `${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}`

/** The business's own view: never the fingerprint. */
export async function bankFor(userId: string) {
  const [row] = await db.select().from(tradeBank).where(eq(tradeBank.userId, userId)).limit(1)
  return row ? { sortCode: sortLabel(row.sortCode), last4: row.last4, accountName: row.accountName, status: row.status as BankStatus, note: row.status === 'rejected' ? row.note : null } : null
}

/** Adding or changing details always goes back to staff to check. */
export async function setBank(userId: string, raw: { sortCode: unknown; account: unknown; accountName: unknown }) {
  const k = key()
  if (!k) return { ok: false as const, error: 'unavailable' }
  const bank = normaliseBank(raw)
  if (!bank) return { ok: false as const, error: 'bad-details' }
  const accountName = typeof raw.accountName === 'string' ? raw.accountName.replace(/\s+/g, ' ').trim() : ''
  if (accountName.length < 2 || accountName.length > 140) return { ok: false as const, error: 'bad-name' }
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return { ok: false as const, error: 'not-a-trade' }
  const values = { fingerprint: fingerprint(k, bank.sortCode, bank.account), sortCode: bank.sortCode, last4: bank.account.slice(-4), accountName, status: 'pending', note: null, checkedAt: null, checkedBy: null, updatedAt: new Date() }
  await db.insert(tradeBank).values({ userId, ...values }).onConflictDoUpdate({ target: tradeBank.userId, set: values })
  return { ok: true as const }
}

export async function removeBank(userId: string) {
  await db.delete(tradeBank).where(eq(tradeBank.userId, userId))
}

/** Staff queue: details waiting for a check, newest first, then the rest. */
export async function bankQueue() {
  const rows = await db
    .select({ userId: tradeBank.userId, businessName: tradeAccount.businessName, companyNumber: tradeAccount.companyNumber, sortCode: tradeBank.sortCode, last4: tradeBank.last4, accountName: tradeBank.accountName, status: tradeBank.status, updatedAt: tradeBank.updatedAt })
    .from(tradeBank)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeBank.userId))
    .orderBy(desc(tradeBank.updatedAt))
    .limit(100)
  return rows.map(r => ({ ...r, sortCode: sortLabel(r.sortCode) })).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
}

export async function reviewBank(userId: string, staffId: string, status: unknown, note: unknown) {
  if (status !== 'verified' && status !== 'rejected') return false
  const text = typeof note === 'string' ? note.trim().slice(0, 300) : ''
  if (status === 'rejected' && !text) return false
  const [row] = await db
    .update(tradeBank)
    .set({ status, note: text || null, checkedAt: new Date(), checkedBy: staffId, updatedAt: new Date() })
    .where(eq(tradeBank.userId, userId))
    .returning({ userId: tradeBank.userId })
  return Boolean(row)
}

const plainName = (s: string) =>
  s.toLowerCase().replace(/&/g, ' and ').replace(/\b(ltd|limited|llp|plc|t\/a|trading as)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * What the deposit page (/pay/<record>) says about a business's bank details, without revealing any of them: whether
 * staff have checked them against a bank letter, and whether the account is in the business's own name. Plus the
 * company's standing as Hobwell last saw it on the register.
 */
export async function depositFacts(recordId: string) {
  const [row] = await db
    .select({ businessName: tradeAccount.businessName, companyStatus: tradeAccount.companyStatus, companyBlocked: tradeAccount.companyBlocked, accountName: tradeBank.accountName, status: tradeBank.status })
    .from(tradeAccount)
    .leftJoin(tradeBank, eq(tradeBank.userId, tradeAccount.userId))
    .where(eq(tradeAccount.publicId, recordId))
    .limit(1)
  if (!row) return null
  const verified = row.status === 'verified'
  const inBusinessName = verified && row.accountName ? plainName(row.accountName) === plainName(row.businessName) : null
  return { bankVerified: verified, inBusinessName, companyStatus: row.companyStatus, companyBlocked: row.companyBlocked }
}

/**
 * The public check, for the business with this record ID. Only details staff have verified count; anything else is
 * "not-checked". The answer reveals nothing about the real details, not even the last digits.
 */
export async function checkBank(recordId: string, raw: { sortCode: unknown; account: unknown }) {
  const k = key()
  const bank = normaliseBank(raw)
  if (!bank) return { result: 'bad-details' as const }
  if (!k) return { result: 'not-checked' as const }
  const [row] = await db
    .select({ fingerprint: tradeBank.fingerprint, status: tradeBank.status })
    .from(tradeBank)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeBank.userId))
    .where(eq(tradeAccount.publicId, recordId))
    .limit(1)
  if (!row || row.status !== 'verified') {
    await countDaily('bankcheck:not-checked')
    return { result: 'not-checked' as const }
  }
  const a = Buffer.from(fingerprint(k, bank.sortCode, bank.account))
  const b = Buffer.from(row.fingerprint)
  const match = a.length === b.length && timingSafeEqual(a, b)
  await countDaily(match ? 'bankcheck:match' : 'bankcheck:no-match')
  return { result: match ? ('match' as const) : ('no-match' as const) }
}
