import 'server-only'
import { newDomainSentence, registeredOn } from '@/lib/check/domain-facts'
import { phonesIn } from '@/lib/check/phone-numbers'
import { checkVat, vatIn, vatSentence } from '@/lib/check/vat'

// The extra checks on a quote's text, shared by the email inbox and WhatsApp: phone numbers (070 personal numbers,
// premium and service-charge numbers), the VAT number (check digits, and HMRC's register when connected), and how
// recently any website the quote mentions was registered. Each comes back as a plain sentence; `serious` ones are
// shown as warnings.

export type Extra = { text: string; serious: boolean }

const SITE = /\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]{2,63}(?:\.[a-z0-9-]{2,63})*\.(?:co\.uk|org\.uk|uk|com|net|org|biz|info|co))\b/gi
const IGNORE = /(^|\.)(hobwell\.co\.uk|gmail\.com|googlemail\.com|outlook\.com|hotmail\.(com|co\.uk)|yahoo\.(com|co\.uk)|icloud\.com|btinternet\.com|facebook\.com|instagram\.com|checkatrade\.com|google\.com|gov\.uk|xero\.com|quickbooks\.com|intuit\.com|sage\.com|stripe\.com|paypal\.com)$/i

export async function quoteExtras(text: string, companyName: string | null, extraDomains: string[] = []): Promise<Extra[]> {
  const out: Extra[] = []
  for (const p of phonesIn(text)) if (p.warning) out.push({ text: `The phone number ${p.number} ${p.warning}`, serious: true })
  const vrn = vatIn(text)
  if (vrn) {
    const v = await checkVat(vrn, companyName).catch(() => null)
    const sentence = v ? vatSentence(v, /\bvat\b/i.test(text)) : null
    if (sentence) out.push(sentence)
  }
  const domains = [...new Set([...extraDomains, ...[...text.matchAll(SITE)].map(m => m[1].toLowerCase())])].filter(d => !IGNORE.test(d)).slice(0, 2)
  for (const d of domains) {
    const sentence = newDomainSentence(d, await registeredOn(d).catch(() => null))
    if (sentence) out.push({ text: sentence, serious: false })
  }
  return out
}
