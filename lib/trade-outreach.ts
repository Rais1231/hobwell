import 'server-only'
import { asc, eq, inArray } from 'drizzle-orm'
import { getProfile, normaliseNumber } from '@/lib/check/companies-house'
import { db } from '@/lib/db'
import { tradeAccount, tradeOutreach } from '@/lib/db/schema'

// Staff tracking of trade companies approached one at a time to join Hobwell (admin page, app/api/admin/outreach).
// A company counts as joined automatically once a trade account gives the same company number.

export const OUTREACH_STATUSES = ['to-contact', 'contacted', 'interested', 'not-interested'] as const
type Status = (typeof OUTREACH_STATUSES)[number]
const ORDER: Record<Status, number> = { interested: 0, contacted: 1, 'to-contact': 2, 'not-interested': 3 }
const MAX_NOTE = 500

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
      joinedAt: joinedAt.get(r.companyNumber) ?? null,
    }))
    .sort((a, b) => Number(Boolean(b.joinedAt)) - Number(Boolean(a.joinedAt)) || ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name))
  const counts = Object.fromEntries(OUTREACH_STATUSES.map(s => [s, items.filter(i => !i.joinedAt && i.status === s).length]))
  return { items, counts: { ...counts, joined: items.filter(i => i.joinedAt).length } }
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

export async function updateOutreach(id: unknown, status: unknown, note: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return false
  if (typeof status !== 'string' || !(OUTREACH_STATUSES as readonly string[]).includes(status)) return false
  if (note !== undefined && note !== null && typeof note !== 'string') return false
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, MAX_NOTE) || null : null
  const [current] = await db.select({ status: tradeOutreach.status }).from(tradeOutreach).where(eq(tradeOutreach.id, id)).limit(1)
  if (!current) return false
  const now = new Date()
  // Moving to a new contact stage records when you last spoke to them; editing a note alone doesn't.
  const contactMoved = status !== 'to-contact' && status !== current.status
  await db
    .update(tradeOutreach)
    .set({ status, note: cleanNote, updatedAt: now, ...(contactMoved ? { lastContactAt: now } : {}) })
    .where(eq(tradeOutreach.id, id))
  return true
}

export async function removeOutreach(id: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) return false
  const [row] = await db.delete(tradeOutreach).where(eq(tradeOutreach.id, id)).returning({ id: tradeOutreach.id })
  return Boolean(row)
}
