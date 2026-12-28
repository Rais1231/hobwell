// What kind of UK phone number a quote, email or listing gives, from Ofcom's National Telephone Numbering Plan. The
// types that matter are fixed by their opening digits, so no lookup is needed:
//   070: "personal numbers". They look like mobiles but can forward anywhere and cost callers far more. Ofcom warns
//        they're used in scams, and a real business has no reason to give one.
//   09:  premium rate. 0871/0872/0873 and 084: service numbers with a charge on top.
//   071-075, 07624, 077-079: mobiles. 01/02: landlines. 03: non-geographic at landline rates. 0800/0808: free.

export type PhoneKind = 'personal' | 'premium' | 'service-charge' | 'mobile' | 'landline' | 'non-geographic' | 'freephone' | 'pager-or-other'
export type PhoneFact = { number: string; kind: PhoneKind; warning: string | null }

const PHONE = /(?:\+44\s?\(?0?\)?\s?|\b0)(\d[\d\s-]{8,13}\d)\b/g

function kindOf(n: string): PhoneKind {
  if (/^70/.test(n)) return 'personal'
  if (/^9/.test(n)) return 'premium'
  if (/^87[123]|^84/.test(n)) return 'service-charge'
  if (/^7(?:[1-5]|624|[7-9])/.test(n)) return 'mobile'
  if (/^[12]/.test(n)) return 'landline'
  if (/^3/.test(n)) return 'non-geographic'
  if (/^80[08]/.test(n)) return 'freephone'
  return 'pager-or-other'
}

const WARNINGS: Partial<Record<PhoneKind, string>> = {
  personal: 'starts 070: that’s a “personal number”, not a mobile. It can be forwarded anywhere, calls cost far more, and Ofcom warns they’re used in scams. Ask for an ordinary mobile or landline number.',
  premium: 'is a premium-rate number (09…). A business has no reason to charge you to call it.',
  'service-charge': 'is a service number (0871, 0872, 0873 or 084…) that charges you on top of a normal call.',
}

/** UK numbers in some text, de-duplicated, with a warning for the kinds that matter. */
export function phonesIn(text: string): PhoneFact[] {
  const seen = new Map<string, PhoneFact>()
  for (const m of text.matchAll(PHONE)) {
    const digits = m[1].replace(/\D/g, '')
    if (digits.length !== 10 && !(digits.length === 9 && /^(?:1|8)/.test(digits))) continue
    const number = `0${digits}`
    if (seen.has(number)) continue
    const kind = kindOf(digits)
    seen.set(number, { number, kind, warning: WARNINGS[kind] ?? null })
    if (seen.size >= 8) break
  }
  return [...seen.values()]
}
