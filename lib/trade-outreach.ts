import 'server-only'
import { asc, eq, inArray } from 'drizzle-orm'
import { getProfile, normaliseNumber } from '@/lib/check/companies-house'
import { niceName } from '@/lib/check/public-report'
import { db } from '@/lib/db'
import { tradeAccount, tradeOutreach } from '@/lib/db/schema'

// Staff tracking of trade companies approached one at a time to join Hobwell (admin page, app/api/admin/outreach).
// A company counts as joined automatically once a trade account gives the same company number.

export const OUTREACH_STATUSES = ['to-contact', 'contacted', 'interested', 'not-interested'] as const
type Status = (typeof OUTREACH_STATUSES)[number]
const ORDER: Record<Status, number> = { interested: 0, contacted: 1, 'to-contact': 2, 'not-interested': 3 }
const MAX_NOTE = 500
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const ukToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })

/** A real calendar date within two years either side of today, or null for none. undefined means invalid. */
function cleanDate(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return undefined
  const ms = Date.parse(`${value}T12:00:00Z`)
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value) return undefined
  return Math.abs(ms - Date.now()) <= 2 * 366 * 86_400_000 ? value : undefined
}

const TRADES: [RegExp, string][] = [
  [/^4322/, 'Plumbing and heating'],
  [/^4321/, 'Electrical'],
  [/^4391/, 'Roofing'],
  [/^433[1-4]/, 'Finishing and decorating'],
  [/^412/, 'Building'],
  [/^43/, 'Building trades'],
  [/^812|^813/, 'Cleaning and gardens'],
]
const tradeFor = (sic: string[] = []) => sic.map(code => TRADES.find(([re]) => re.test(code))?.[1]).find(Boolean) ?? null

export async function outreachList() {
  const rows = await db.select().from(tradeOutreach).orderBy(asc(tradeOutreach.name))
  const numbers = rows.map(r => r.companyNumber)
  const joined = numbers.length
    ? await db.select({ number: tradeAccount.companyNumber, at: tradeAccount.createdAt }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, numbers))
    : []
  const joinedAt = new Map(joined.map(j => [j.number, j.at]))
  const today = ukToday()
  const items = rows
    .map(r => ({
      id: r.id,
      companyNumber: r.companyNumber,
      name: r.name,
      trade: r.trade,
      area: r.area,
      since: r.since,
      status: (OUTREACH_STATUSES as readonly string[]).includes(r.status) ? (r.status as Status) : 'to-contact',
      note: r.note,
      lastContactAt: r.lastContactAt,
      callBackOn: r.callBackOn,
      website: r.website,
      email: r.email,
      joinedAt: joinedAt.get(r.companyNumber) ?? null,
    }))
    .map(i => ({ ...i, callBackDue: Boolean(i.callBackOn && !i.joinedAt && i.status !== 'not-interested' && i.callBackOn <= today) }))
    // Call-backs that are due come first (oldest first), then joined, then by stage and name.
    .sort(
      (a, b) =>
        Number(b.callBackDue) - Number(a.callBackDue) ||
        (a.callBackDue && b.callBackDue ? (a.callBackOn as string).localeCompare(b.callBackOn as string) : 0) ||
        Number(Boolean(b.joinedAt)) - Number(Boolean(a.joinedAt)) ||
        ORDER[a.status] - ORDER[b.status] ||
        a.name.localeCompare(b.name),
    )
  const counts = Object.fromEntries(OUTREACH_STATUSES.map(s => [s, items.filter(i => !i.joinedAt && i.status === s).length])) as Record<Status, number>
  return { items, today, counts: { ...counts, joined: items.filter(i => i.joinedAt).length, callBacksDue: items.filter(i => i.callBackDue).length } }
}

/** Adds a company by number, with its name, trade and area read from Companies House. */
export async function addOutreach(raw: unknown): Promise<'ok' | 'exists' | 'invalid' | 'not-found' | 'unavailable'> {
  if (typeof raw !== 'string' || raw.length > 20) return 'invalid'
  const number = normaliseNumber(raw)
  if (!number) return 'invalid'
  const profile = await getProfile(number)
  if (!profile.ok) return profile.reason === 'not-found' ? 'not-found' : 'unavailable'
  const p = profile.data
  const office = p.registered_office_address
  const area = [office?.locality, office?.postal_code?.trim().toUpperCase().split(/\s+/)[0]].filter(Boolean).join(' ') || null
  const [row] = await db
    .insert(tradeOutreach)
    .values({ companyNumber: number, name: p.company_name, trade: tradeFor(p.sic_codes), area, since: p.date_of_creation?.slice(0, 4) ?? null })
    .onConflictDoNothing({ target: tradeOutreach.companyNumber })
    .returning({ id: tradeOutreach.id })
  return row ? 'ok' : 'exists'
}

export async function updateOutreach(id: unknown, status: unknown, note: unknown, callBackOn?: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return false
  if (typeof status !== 'string' || !(OUTREACH_STATUSES as readonly string[]).includes(status)) return false
  if (note !== undefined && note !== null && typeof note !== 'string') return false
  const callBack = cleanDate(callBackOn)
  if (callBack === undefined) return false
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, MAX_NOTE) || null : null
  const [current] = await db.select({ status: tradeOutreach.status }).from(tradeOutreach).where(eq(tradeOutreach.id, id)).limit(1)
  if (!current) return false
  const now = new Date()
  // Moving to a new contact stage records when you last spoke to them; editing a note alone doesn't.
  const contactMoved = status !== 'to-contact' && status !== current.status
  await db
    .update(tradeOutreach)
    .set({ status, note: cleanNote, callBackOn: status === 'not-interested' ? null : callBack, updatedAt: now, ...(contactMoved ? { lastContactAt: now } : {}) })
    .where(eq(tradeOutreach.id, id))
  return true
}

export async function removeOutreach(id: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return false
  const [row] = await db.delete(tradeOutreach).where(eq(tradeOutreach.id, id)).returning({ id: tradeOutreach.id })
  return Boolean(row)
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i
/** A UK mobile as +447…, or null. */
const ukMobile = (raw: string) => {
  const digits = raw.replace(/[\s()-]/g, '')
  const m = /^(?:\+44|0044|0)(7\d{9})$/.exec(digits)
  return m ? `+44${m[1]}` : null
}

/**
 * "Send me enquiries" on /join: a business leaves one mobile or email, with its company number (usually from the
 * letter's QR). It joins the outreach list as interested, with a call-back today, so staff ring or email the same
 * day. No account is created; jobs still need the ID and insurance checks.
 */
export async function requestEnquiries(raw: { number: unknown; contact: unknown; code: unknown }) {
  const number = typeof raw.number === 'string' && raw.number.length <= 20 ? normaliseNumber(raw.number) : null
  if (!number) return { ok: false as const, error: 'number' }
  const contact = typeof raw.contact === 'string' ? raw.contact.trim().slice(0, 254) : ''
  const phone = ukMobile(contact)
  const email = !phone && EMAIL.test(contact) ? contact.toLowerCase() : null
  if (!phone && !email) return { ok: false as const, error: 'contact' }
  // Only a company not yet on the list needs looking up on Companies House.
  const [listed] = await db.select({ id: tradeOutreach.id }).from(tradeOutreach).where(eq(tradeOutreach.companyNumber, number)).limit(1)
  if (!listed) {
    const added = await addOutreach(number)
    if (added === 'not-found' || added === 'invalid') return { ok: false as const, error: 'number' }
    if (added === 'unavailable') return { ok: false as const, error: 'unavailable' }
  }
  const code = typeof raw.code === 'string' && /^[LABCD]\d{3}$/.test(raw.code) ? raw.code : null
  const today = ukToday()
  // The form is public, so a request never overwrites what staff hold: it's added to the end of the note, marked
  // unverified; phone and email are filled in only when empty; and a company staff recorded as not interested keeps
  // that status (staff see the request and decide).
  const request = `Asked for enquiries on hobwell.co.uk/join${code ? ` (letter ${code})` : ''} on ${today}: ${phone ?? email} (not verified).`
  const [current] = await db
    .select({ status: tradeOutreach.status, note: tradeOutreach.note, phone: tradeOutreach.phone, email: tradeOutreach.email, callBackOn: tradeOutreach.callBackOn })
    .from(tradeOutreach)
    .where(eq(tradeOutreach.companyNumber, number))
    .limit(1)
  const optedOut = current?.status === 'not-interested'
  const kept = current?.note?.trim() ?? ''
  const note = kept ? `${kept}\n${request}`.slice(0, MAX_NOTE) : request.slice(0, MAX_NOTE)
  const [row] = await db
    .update(tradeOutreach)
    .set({
      note: kept.length >= MAX_NOTE ? kept : note,
      updatedAt: new Date(),
      ...(optedOut ? {} : { status: 'interested', callBackOn: today }),
      ...(phone && !current?.phone ? { phone } : {}),
      ...(email && !current?.email ? { email } : {}),
    })
    .where(eq(tradeOutreach.companyNumber, number))
    .returning({ name: tradeOutreach.name })
  return { ok: true as const, number, name: row ? niceName(row.name) : number, code, by: phone ? ('mobile' as const) : ('email' as const) }
}
