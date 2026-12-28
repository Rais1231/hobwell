import 'server-only'

// VAT numbers on quotes and invoices. Charging VAT without being VAT-registered is a common overcharge (20% the
// business keeps), and a made-up VAT number is a strong warning sign.
//
// Two layers:
//   1. The check digits. Every UK VAT number's last two digits are a checksum of the first seven (HMRC's "mod 97"
//      and, for newer numbers, "mod 9755" schemes), so most made-up numbers fail. Works with no account.
//   2. HMRC's "Check a UK VAT number" API: whether it's registered, and to which business name and postcode. Used
//      only when HMRC_CLIENT_ID and HMRC_CLIENT_SECRET are set (HMRC Developer Hub, application-restricted, read:vat).
//      HMRC's terms: for due diligence on VAT-registered businesses, which is what this is.

const VAT = /\bVAT\s*(?:reg(?:istration|\.)?\s*)?(?:no\.?|number|num\.?|#)?\s*[:.]?\s*(?:GB)?\s*(\d{3}\s?\d{4}\s?\d{2})(?:\s?\d{3})?\b/i
const API = 'https://api.service.hmrc.gov.uk'

export function vatIn(text: string) {
  const m = VAT.exec(text)
  return m ? m[1].replace(/\s/g, '') : null
}

/** Whether a 9-digit UK VAT number's check digits are right. */
export function vatChecksumValid(vrn: string) {
  if (!/^\d{9}$/.test(vrn)) return false
  const d = vrn.split('').map(Number)
  const weighted = d.slice(0, 7).reduce((sum, digit, i) => sum + digit * (8 - i), 0)
  const check = d[7] * 10 + d[8]
  return (weighted + check) % 97 === 0 || (weighted + check + 55) % 97 === 0
}

let token: { value: string; until: number } | null = null

async function hmrcToken() {
  const id = process.env.HMRC_CLIENT_ID
  const secret = process.env.HMRC_CLIENT_SECRET
  if (!id || !secret) return null
  if (token && token.until > Date.now() + 60_000) return token.value
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials', scope: 'read:vat' }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)
  if (!res?.ok) return null
  const data = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) return null
  token = { value: data.access_token, until: Date.now() + (data.expires_in ?? 3600) * 1000 }
  return token.value
}

export type VatFact =
  | { vrn: string; result: 'bad-checksum' }
  | { vrn: string; result: 'checksum-ok' }
  | { vrn: string; result: 'not-registered' }
  | { vrn: string; result: 'registered'; name: string; postcode: string | null; matchesCompany: boolean | null }

const simple = (s: string) => s.toLowerCase().replace(/\b(ltd|limited|llp|plc|the|and|&)\b/g, ' ').replace(/[^a-z0-9]/g, '')

export async function checkVat(vrn: string, companyName: string | null): Promise<VatFact> {
  if (!vatChecksumValid(vrn)) return { vrn, result: 'bad-checksum' }
  const bearer = await hmrcToken()
  if (!bearer) return { vrn, result: 'checksum-ok' }
  const res = await fetch(`${API}/organisations/vat/check-vat-number/lookup/${vrn}`, {
    headers: { Accept: 'application/vnd.hmrc.2.0+json', Authorization: `Bearer ${bearer}` },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)
  if (res?.status === 404) return { vrn, result: 'not-registered' }
  if (!res?.ok) return { vrn, result: 'checksum-ok' }
  const data = (await res.json()) as { target?: { name?: string; address?: { postcode?: string } } }
  const name = data.target?.name ?? ''
  return { vrn, result: 'registered', name, postcode: data.target?.address?.postcode ?? null, matchesCompany: companyName ? simple(name) === simple(companyName) || simple(name).includes(simple(companyName)) || simple(companyName).includes(simple(name)) : null }
}

/** The VAT sentence for a reply, or null when there's nothing worth saying. */
export function vatSentence(v: VatFact, quoteChargesVat: boolean): { text: string; serious: boolean } | null {
  if (v.result === 'bad-checksum') return { text: `The VAT number on the quote (${v.vrn}) isn’t a valid UK VAT number: its check digits are wrong. If they’re charging VAT, ask for their VAT certificate before paying it.`, serious: true }
  if (v.result === 'not-registered') return { text: `HMRC has no business registered for VAT under ${v.vrn}, the number on the quote. Don’t pay VAT on it until they show you their VAT certificate.`, serious: true }
  if (v.result === 'registered' && v.matchesCompany === false) return { text: `The VAT number ${v.vrn} is registered with HMRC to “${v.name}”, not the business on the quote. Ask them why.`, serious: true }
  if (v.result === 'registered') return { text: `The VAT number ${v.vrn} is registered with HMRC to ${v.name}.`, serious: false }
  return quoteChargesVat ? { text: `The VAT number on the quote (${v.vrn}) is a valid UK VAT number format.`, serious: false } : null
}
