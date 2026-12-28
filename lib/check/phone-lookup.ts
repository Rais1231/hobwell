import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { openTrades, publicIdFor } from '@/lib/open-standard'
import { phonesIn, type PhoneKind } from '@/lib/check/phone-numbers'

// "Who is this number?" for someone a business has called or texted. Two answers, both from data Hobwell may use:
//   - what kind of number it is, from Ofcom's numbering plan (personal 070 numbers and premium rates are warned about);
//   - whether it's the business phone of a trade checked by Hobwell. Only trades that turned on "Let homeowners
//     check your number" are matched, and only while they're in the open directory with ID and insurance checked.
//     The number itself is never shown to anyone: the person asking already has it.
// Nothing is looked up anywhere else, and the number asked about isn't stored.

export type PhoneBusiness = { id: string; businessName: string; trade: string; companyNumber: string | null }
export type PhoneCheck = { number: string; kind: PhoneKind; warning: string | null; text: string; businesses: PhoneBusiness[] }

const KIND: Record<PhoneKind, string> = {
  personal: 'a “personal number” (070)',
  premium: 'a premium-rate number',
  'service-charge': 'a number with a service charge on top',
  mobile: 'a UK mobile number',
  landline: 'a UK landline number',
  'non-geographic': 'a UK non-geographic number (03), charged like a landline',
  freephone: 'a UK freephone number',
  'pager-or-other': 'an unusual UK number type',
}

export function nationalPhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, '')
  if (/^\+44\d{9,10}$/.test(d)) return `0${d.slice(3)}`
  if (/^0044\d{9,10}$/.test(d)) return `0${d.slice(4)}`
  if (/^0\d{9,10}$/.test(d)) return d
  return null
}

export async function checkPhone(raw: string): Promise<PhoneCheck | null> {
  const number = nationalPhone(raw)
  if (!number) return null
  const fact = phonesIn(number)[0]
  const kind: PhoneKind = fact?.kind ?? 'pager-or-other'
  const warning = fact?.warning ?? null

  const rows = await db
    .select({ userId: tradeAccount.userId })
    .from(tradeAccount)
    .where(and(eq(tradeAccount.phoneLookup, true), eq(tradeAccount.openDirectory, true), inArray(tradeAccount.phone, [number, `+44${number.slice(1)}`])))
    .limit(3)
  const open = rows.length ? await openTrades() : []
  const businesses = rows
    .map(r => open.find(t => t.id === publicIdFor(r.userId)))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .map(t => ({ id: t.id, businessName: t.businessName, trade: t.trade, companyNumber: t.companyNumber }))

  let text: string
  if (businesses.length === 1) {
    const b = businesses[0]
    text = `This is the business phone of ${b.businessName}, checked by Hobwell (ID and insurance).`
  } else if (businesses.length > 1) {
    text = 'This number is the business phone of more than one business checked by Hobwell. Ask which business you’re dealing with.'
  } else if (warning) {
    text = `This number ${warning}`
  } else {
    text = `This is ${KIND[kind]}. It isn’t the listed number of any business checked by Hobwell. That isn’t a bad sign on its own, as most businesses aren’t on Hobwell yet. Ask them for their company name or number, and check that.`
  }
  return { number, kind, warning, text, businesses }
}
