import 'server-only'
import { desc, eq, inArray } from 'drizzle-orm'
import { BASE_CREDENTIALS, CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { checkCompany } from '@/lib/company-watch'
import { db } from '@/lib/db'
import { tradeAccount, tradeCredential } from '@/lib/db/schema'
import { credentialState } from '@/lib/matching'
import { isPublicId, publicIdFor } from '@/lib/open-standard'
import { ISSUER, signCredential, verifyReceipt } from '@/lib/receipts'

// Live trade verification. Anyone (a homeowner, letting agent, insurer or lender) can ask Hobwell for a signed
// statement of where a listed business stands right now: its Companies House status, re-read from the register
// if Hobwell's copy is over an hour old, and each check Hobwell has made (ID, insurance, Gas Safe and the other
// registers) with when it was checked and when it runs out.
//
// It's a W3C Verifiable Credential signed with the same Ed25519 key as work receipts
// (/.well-known/hobwell-keys.json), timestamped and valid for 24 hours, so it can be stored as evidence of what
// was true at the moment money was released, and checked later without trusting Hobwell's pages.
//
// Only businesses that opted in to the open directory can be looked up, and only public facts are signed: never
// policy or ID numbers, contact details or anything about customers.

const FRESH_MS = 60 * 60_000
const VALID_MS = 24 * 60 * 60_000
const CH_URL = (number: string) => `https://find-and-update.company-information.service.gov.uk/company/${number}`

export const verifyUrl = (id: string) => `${ISSUER}/verify/${id}`

type CheckStatus = 'current' | 'expired' | 'not-current'

export type VerificationCredential = {
  '@context': string[]
  type: string[]
  id: string
  issuer: { id: string; name: string }
  validFrom: string
  validUntil: string
  credentialSubject: {
    id: string
    type: 'TradeBusiness'
    name: string
    trade: string | null
    /** True only when the company (if any) is active and every check is current. */
    allCurrent: boolean
    company: {
      number: string | null
      /** not-a-company: a sole trader or partnership, with no Companies House record to check. */
      status: 'active' | 'not-active' | 'not-a-company' | 'unknown'
      registerStatus: string | null
      checkedAt: string | null
      source: string | null
    }
    checks: { type: string; label: string; scheme: string | null; status: CheckStatus; checkedOn: string | null; expiresOn: string | null; method: string }[]
  }
}

async function listedAccount(id: string) {
  if (!isPublicId(id)) return null
  const listed = await db.select().from(tradeAccount).where(eq(tradeAccount.openDirectory, true)).limit(5000)
  return listed.find(t => publicIdFor(t.userId) === id) ?? null
}

function registerFor(type: CredentialType, scheme: string | null) {
  const spec = CREDENTIALS[type]
  return (scheme && spec.schemeRegisters?.[scheme]) || spec.register || null
}

/**
 * Issues a fresh signed verification for a listed business, or null if the ID isn't a listed business or signing
 * isn't available. A blocked company is still answered: "not active" is exactly what a lender needs to see.
 */
export async function issueVerification(id: string, link: (path: string) => string) {
  let account = await listedAccount(id)
  if (!account) return null

  if (account.companyNumber && (!account.companyCheckedAt || Date.now() - account.companyCheckedAt.getTime() > FRESH_MS)) {
    // Read failures leave the last known status in place, with its older checkedAt showing how old it is.
    if (await checkCompany(account.userId, link).catch(() => null)) {
      const [fresh] = await db.select().from(tradeAccount).where(eq(tradeAccount.userId, account.userId)).limit(1)
      if (fresh) account = fresh
    }
  }

  const rows = await db.select().from(tradeCredential).where(inArray(tradeCredential.userId, [account.userId])).orderBy(desc(tradeCredential.updatedAt))
  const latest = new Map<string, (typeof rows)[number]>()
  for (const row of rows) if (!latest.has(row.type)) latest.set(row.type, row)

  const checks: VerificationCredential['credentialSubject']['checks'] = []
  const types = new Set<string>([...BASE_CREDENTIALS, ...latest.keys()])
  for (const type of types) {
    const spec = CREDENTIALS[type as CredentialType]
    if (!spec) continue
    const row = latest.get(type)
    const state = row ? credentialState(row) : null
    const isBase = (BASE_CREDENTIALS as readonly string[]).includes(type)
    // Other registrations appear only once they've been verified at some point; a pending or rejected one says nothing.
    if (!isBase && state !== 'verified' && state !== 'expired') continue
    const status: CheckStatus = state === 'verified' ? 'current' : state === 'expired' ? 'expired' : 'not-current'
    const register = row ? registerFor(type as CredentialType, row.scheme) : spec.register ?? null
    checks.push({
      type,
      label: spec.label,
      scheme: row?.scheme ?? null,
      status,
      checkedOn: status === 'not-current' ? null : (row?.checkedAt?.toISOString().slice(0, 10) ?? null),
      expiresOn: status === 'not-current' ? null : (row?.expiresOn ?? null),
      method: register ? `Checked by the Hobwell team against ${new URL(register).hostname.replace(/^www\./, '')}` : 'Checked by the Hobwell team against the original document',
    })
  }

  const company: VerificationCredential['credentialSubject']['company'] = account.companyNumber
    ? {
        number: account.companyNumber,
        status: !account.companyCheckedAt ? 'unknown' : account.companyBlocked ? 'not-active' : 'active',
        registerStatus: account.companyStatus,
        checkedAt: account.companyCheckedAt?.toISOString() ?? null,
        source: CH_URL(account.companyNumber),
      }
    : { number: null, status: 'not-a-company', registerStatus: null, checkedAt: null, source: null }

  const now = new Date()
  const credential: VerificationCredential = {
    '@context': ['https://www.w3.org/ns/credentials/v2'],
    type: ['VerifiableCredential', 'HobwellTradeVerification'],
    id: `${verifyUrl(id)}#${now.getTime()}`,
    issuer: { id: ISSUER, name: 'Hobwell' },
    validFrom: now.toISOString(),
    validUntil: new Date(now.getTime() + VALID_MS).toISOString(),
    credentialSubject: {
      id: `${ISSUER}/r/${id}`,
      type: 'TradeBusiness',
      name: account.businessName,
      trade: account.trade,
      allCurrent: (company.status === 'active' || company.status === 'not-a-company') && checks.every(c => c.status === 'current'),
      company,
      checks,
    },
  }
  const jws = signCredential(credential)
  return jws ? { id, jws, credential } : null
}
export type IssuedVerification = NonNullable<Awaited<ReturnType<typeof issueVerification>>>

/**
 * Checks a verification someone holds. A genuine but expired one still says what was true when it was issued,
 * so it's reported as genuine with expired: true rather than rejected.
 */
export function checkVerification(jws: unknown) {
  const result = verifyReceipt(jws)
  if (!result.valid) return result
  const credential = result.credential as unknown as VerificationCredential
  if (!credential.type?.includes('HobwellTradeVerification')) return { valid: false as const, reason: 'not-a-verification' }
  return { valid: true as const, expired: Date.parse(credential.validUntil) < Date.now(), credential }
}
