import 'server-only'
import { checkBank } from '@/lib/bank-check'
import { recordIdForCompany } from '@/lib/open-standard'

// The bank details printed on a quote or invoice, checked against the account Hobwell has verified for that business
// (lib/bank-check.ts). Only the result is used: the numbers aren't kept or shown back.

const SORT = /sort\s*code[:.\s]*(\d{2})[-\s]?(\d{2})[-\s]?(\d{2})\b/i
const ACCOUNT = /\b(?:account|acc|a\/c)\s*(?:no\.?|number|num\.?|#)?[:.\s]*(\d{4}\s?\d{4})\b/i

export function bankDetailsIn(text: string) {
  const s = SORT.exec(text)
  const a = ACCOUNT.exec(text)
  return s && a ? { sortCode: `${s[1]}${s[2]}${s[3]}`, account: a[1].replace(/\s/g, '') } : null
}

export type InvoiceBank = { found: boolean; result: 'match' | 'no-match' | 'not-checked' | null }

export async function checkInvoiceBank(text: string, companyNumber: string | null): Promise<InvoiceBank> {
  const details = bankDetailsIn(text)
  if (!details) return { found: false, result: null }
  if (!companyNumber) return { found: true, result: null }
  const id = await recordIdForCompany(companyNumber).catch(() => null)
  if (!id) return { found: true, result: 'not-checked' }
  const r = await checkBank(id, details).catch(() => null)
  return { found: true, result: r && r.result !== 'bad-details' ? r.result : null }
}
