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

// The name the money would go to: "Account name: J Smith", "Payee: …", "Pay to: …", "Beneficiary: …".
const ACCOUNT_NAME = /\b(?:account\s*name|a\/c\s*name|name\s*on\s*(?:the\s*)?account|payee|pay\s*to|beneficiary|account\s*holder)\s*[:\-–]\s*([A-Za-z][A-Za-z0-9&'’.,\- ]{1,70})/i
const LEGAL = /\b(ltd|limited|llp|plc|cic)\b\.?/gi
const BUSINESS_WORD = /\b(ltd|limited|llp|plc|services?|build(?:ers?|ing)?|construction|plumbing|heating|electrical|roofing|joinery|carpentry|decorat\w*|home|homes|property|properties|maintenance|solutions|group|contractors?|trade|trading|t\/a|&)\b/i
const core = (name: string) => name.toUpperCase().replace(LEGAL, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\b(THE|AND)\b/g, ' ').replace(/\s+/g, ' ').trim()

export type AccountName = { name: string; verdict: 'match' | 'person' | 'different' }

/** The account name on the quote, compared with the company the quote is from. */
export function accountNameIn(text: string, companyName: string | null): AccountName | null {
  const raw = ACCOUNT_NAME.exec(text)?.[1]?.split(/\s{2,}|\b(?:sort|account\s*(?:no|number)|acc\s*no|a\/c\s*no|iban|ref)\b/i)[0]?.replace(/[.,\s-]+$/, '').trim()
  if (!raw || raw.length < 2) return null
  if (!companyName) return null
  const a = core(raw)
  const c = core(companyName)
  if (!a || !c) return null
  const words = (x: string) => x.split(' ').filter(w => w.length > 1)
  const shared = words(a).filter(w => words(c).includes(w)).length
  if (a === c || a.includes(c) || c.includes(a) || shared >= Math.min(2, words(c).length)) return { name: raw, verdict: 'match' }
  // 1–3 words with no business words ("J Smith", "John Paul Smith", "Mr D Jones") reads as a person's own account.
  const looksPersonal = !BUSINESS_WORD.test(raw) && raw.split(/\s+/).length <= 4 && !/\d/.test(raw)
  return { name: raw, verdict: looksPersonal ? 'person' : 'different' }
}

export type InvoiceBank = { found: boolean; result: 'match' | 'no-match' | 'not-checked' | null; accountName?: AccountName | null; payeeName?: string | null }

export async function checkInvoiceBank(text: string, companyNumber: string | null, companyName: string | null = null): Promise<InvoiceBank> {
  const details = bankDetailsIn(text)
  const accountName = accountNameIn(text, companyName)
  if (!details) return { found: Boolean(accountName), result: null, accountName, payeeName: companyName }
  if (!companyNumber) return { found: true, result: null, accountName, payeeName: companyName }
  const id = await recordIdForCompany(companyNumber).catch(() => null)
  if (!id) return { found: true, result: 'not-checked', accountName, payeeName: companyName }
  const r = await checkBank(id, details).catch(() => null)
  return { found: true, result: r && r.result !== 'bad-details' ? r.result : null, accountName, payeeName: companyName }
}

/**
 * What to say about who the money goes to, for WhatsApp and email. The homeowner's own bank runs Confirmation of
 * Payee when they pay, so they're told the exact name to expect, and that a mismatch means stop.
 */
export function payeeSentences(b: InvoiceBank): { text: string; serious: boolean }[] {
  const out: { text: string; serious: boolean }[] = []
  const company = b.payeeName
  const n = b.accountName
  if (n?.verdict === 'person' && company)
    out.push({ text: `The account name on the quote is “${n.name}”, which looks like a person’s own account, but the quote is from ${company}. A limited company’s payments should go to an account in the company’s name. Ask why before paying, and don’t pay a deposit into a personal account.`, serious: true })
  else if (n?.verdict === 'different' && company)
    out.push({ text: `The account name on the quote is “${n.name}”, not ${company}. It could be a trading name, but ask them to explain, and check it on a call to a number you already trust.`, serious: true })
  if (b.found && company && /\b(ltd|limited|llp|plc)\b/i.test(company))
    out.push({ text: `When you pay, your bank will check the name on the account (Confirmation of Payee). Type the payee as “${company}”. If your bank says it doesn’t match, or shows a different name, stop and call them on a number from their official website, not the quote.`, serious: false })
  return out
}
