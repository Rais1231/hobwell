import 'server-only'
import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { ISSUER, signCredential, verifyReceipt } from '@/lib/receipts'

// Deposit check receipts. When the bank details someone is about to pay match the account Hobwell has checked for a
// business (lib/bank-check.ts), they get a signed receipt saying so: which business, its company status that day, the
// sort code and last 4 digits checked, and when. It's signed with the same published key as work receipts
// (/.well-known/hobwell-keys.json), so anyone can confirm it's genuine. Hobwell keeps no copy and never moves money:
// the receipt is a link the homeowner keeps (/deposit-check#<receipt>), proof they checked before paying.

export type DepositCheckCredential = {
  '@context': string[]
  type: string[]
  id: string
  issuer: { id: string; name: string }
  validFrom: string
  credentialSubject: {
    type: 'BankDetailsCheck'
    result: 'match'
    checkedAt: string
    account: { sortCode: string; endsWith: string }
    business: { name: string; trade: string | null; hobwellRecord: string; companyNumber: string | null; companyStatus: string | null }
  }
}

export async function issueDepositCheck(recordId: string, sortCode: string, account: string): Promise<string | null> {
  const [t] = await db
    .select({ businessName: tradeAccount.businessName, trade: tradeAccount.trade, companyNumber: tradeAccount.companyNumber, companyStatus: tradeAccount.companyStatus, companyBlocked: tradeAccount.companyBlocked })
    .from(tradeAccount)
    .where(eq(tradeAccount.publicId, recordId))
    .limit(1)
  if (!t) return null
  const now = new Date().toISOString()
  const credential: DepositCheckCredential = {
    '@context': ['https://www.w3.org/ns/credentials/v2'],
    type: ['VerifiableCredential', 'BankDetailsCheck'],
    id: `${ISSUER}/deposit-check/${randomBytes(12).toString('base64url')}`,
    issuer: { id: ISSUER, name: 'Hobwell' },
    validFrom: now,
    credentialSubject: {
      type: 'BankDetailsCheck',
      result: 'match',
      checkedAt: now,
      account: { sortCode: `${sortCode.slice(0, 2)}-${sortCode.slice(2, 4)}-${sortCode.slice(4, 6)}`, endsWith: account.slice(-4) },
      business: {
        name: t.businessName,
        trade: t.trade ?? null,
        hobwellRecord: `${ISSUER}/r/${recordId}`,
        companyNumber: t.companyNumber ?? null,
        companyStatus: t.companyNumber ? (t.companyBlocked ? `not active (${t.companyStatus ?? 'see register'})` : (t.companyStatus ?? null)) : null,
      },
    },
  }
  return signCredential(credential)
}

export function verifyDepositCheck(jws: unknown) {
  const r = verifyReceipt(jws)
  if (!r.valid) return r
  const c = r.credential as unknown as DepositCheckCredential
  if (!c.type?.includes('BankDetailsCheck')) return { valid: false as const, reason: 'not-a-deposit-check' }
  return { valid: true as const, credential: c }
}
