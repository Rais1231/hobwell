import 'server-only'
import { createHmac, randomBytes } from 'node:crypto'
import { and, count, desc, eq, gte, inArray, isNotNull, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { doorstepAlert, doorstepDistrict, doorstepReport } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { doorstepAlertConfirmEmail, doorstepWarningEmail } from '@/lib/email-templates'
import { scrubNote } from '@/lib/scrub'

// The doorstep scam radar (/doorstep). Anyone can report a pushy or suspicious doorstep caller in a few taps:
// what they offered, how they behaved and the postcode district. Nobody is named: no business, person, phone
// number or vehicle is collected, so a report can't accuse anyone. A local warning only appears once at least two
// different people report the same kind of offer in the same district within a fortnight, so one person can't
// make a warning alone. Staff can hide any report from /admin, which takes it out of every count.

export const OFFERS = {
  roofing: { label: 'Roofing or chimney work', phrase: 'offering roofing or chimney work' },
  gutters: { label: 'Gutters, fascias or soffits', phrase: 'offering gutter or fascia work' },
  driveway: { label: 'Driveway, patio or paving', phrase: 'offering driveway or patio work' },
  trees: { label: 'Tree or garden work', phrase: 'offering tree or garden work' },
  urgent: { label: 'Said I need urgent repairs', phrase: 'telling people they need urgent repairs' },
  other: { label: 'Something else', phrase: 'offering work at the door' },
} as const

export const TACTICS = {
  pushy: { label: 'Pushy, or “today only”', phrase: 'pushed for a decision today' },
  cash: { label: 'Asked for cash or a deposit upfront', phrase: 'asked for cash upfront' },
  nearby: { label: 'Said they were “working nearby”', phrase: 'said they were working nearby' },
  official: { label: 'Claimed to be from the council or a utility', phrase: 'claimed to be from the council or a utility' },
} as const

type Offer = keyof typeof OFFERS
type Tactic = keyof typeof TACTICS

const DAY = 86_400_000
export const WINDOW_DAYS = 14
const MIN_PEOPLE = 2
const KEEP_DAYS = 90
export const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TOKEN = /^[A-Za-z0-9_-]{32}$/
const MAX_ALERTS_PER_EMAIL = 3
const CONFIRM_FOR_DAYS = 7

const newToken = () => randomBytes(24).toString('base64url')
export const normaliseDistrict = (value: unknown) => (typeof value === 'string' ? value.trim().toUpperCase().replace(/\s+/g, ' ').split(' ')[0].slice(0, 4) : '')

/** One-way and keyed with the site secret: the same visitor always gets the same code, and it can't be reversed. */
export function reporterCode(ip: string) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(`hobwell:doorstep:${ip}`).digest('base64url').slice(0, 22)
}

export function parseReport(body: Record<string, unknown>) {
  const district = normaliseDistrict(body.district)
  if (!DISTRICT.test(district)) return { ok: false as const, reason: 'bad-district' }
  const offer = typeof body.offer === 'string' && Object.hasOwn(OFFERS, body.offer) ? (body.offer as Offer) : null
  if (!offer) return { ok: false as const, reason: 'bad-offer' }
  const raw = Array.isArray(body.tactics) ? body.tactics : []
  const tactics = [...new Set(raw.filter((t): t is Tactic => typeof t === 'string' && Object.hasOwn(TACTICS, t)))]
  return { ok: true as const, value: { district, offer, tactics, note: scrubNote(body.note, 500) } }
}

export async function saveReport(report: Extract<ReturnType<typeof parseReport>, { ok: true }>['value'], reporter: string) {
  await db.insert(doorstepReport).values({ ...report, reporter })
}

export type Warning = { district: string; offer: string; reports: number; people: number; tactics: string[]; text: string; latest: string }

/** Live warnings: at least two different people reporting the same kind of offer in a district this fortnight. */
export async function warningsFor(districts?: string[], now = new Date()) {
  const since = new Date(now.getTime() - WINDOW_DAYS * DAY)
  const rows = await db
    .select({ district: doorstepReport.district, offer: doorstepReport.offer, tactics: doorstepReport.tactics, reporter: doorstepReport.reporter, createdAt: doorstepReport.createdAt })
    .from(doorstepReport)
    .where(and(eq(doorstepReport.hidden, false), gte(doorstepReport.createdAt, since), districts?.length ? inArray(doorstepReport.district, districts) : undefined))
  const groups = new Map<string, typeof rows>()
  for (const row of rows) {
    const key = `${row.district}|${row.offer}`
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  const warnings: Warning[] = []
  for (const group of groups.values()) {
    const people = new Set(group.map(r => r.reporter)).size
    if (people < MIN_PEOPLE) continue
    const { district, offer } = group[0]
    // A tactic is only mentioned once two different people reported it, for the same reason.
    const tactics = (Object.keys(TACTICS) as Tactic[]).filter(t => new Set(group.filter(r => r.tactics.includes(t)).map(r => r.reporter)).size >= MIN_PEOPLE)
    const phrase = OFFERS[offer as Offer]?.phrase ?? OFFERS.other.phrase
    const how = tactics.map(t => TACTICS[t].phrase)
    const howText = how.length ? `. Some ${how.length > 1 ? `${how.slice(0, -1).join(', ')} and ${how.at(-1)}` : how[0]}` : ''
    warnings.push({
      district,
      offer: OFFERS[offer as Offer]?.label ?? offer,
      reports: group.length,
      people,
      tactics: tactics.map(t => TACTICS[t].label),
      text: `${group.length} reports in ${district} in the last two weeks of people ${phrase}${howText}.`,
      latest: new Date(Math.max(...group.map(r => r.createdAt.getTime()))).toISOString(),
    })
  }
  return warnings.sort((a, b) => b.people - a.people || b.latest.localeCompare(a.latest))
}

// ---------- Weekly email warnings for an area ----------

export function parseAlert(body: Record<string, unknown> | null) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : ''
  const district = normaliseDistrict(body?.district)
  if (!EMAIL.test(email) || !DISTRICT.test(district)) return null
  return { email, district }
}

export async function requestAlert(input: { email: string; district: string }, link: (path: string) => string) {
  const [existing] = await db.select().from(doorstepAlert).where(and(eq(doorstepAlert.email, input.email), eq(doorstepAlert.district, input.district))).limit(1)
  if (!existing) {
    const [{ n }] = await db.select({ n: count() }).from(doorstepAlert).where(eq(doorstepAlert.email, input.email))
    if (n >= MAX_ALERTS_PER_EMAIL) return { ok: false as const, reason: 'too-many' }
  }
  const confirmToken = newToken()
  if (existing) await db.update(doorstepAlert).set({ confirmToken, updatedAt: new Date() }).where(eq(doorstepAlert.id, existing.id))
  else await db.insert(doorstepAlert).values({ ...input, confirmToken, unsubscribeToken: newToken() }).onConflictDoNothing()
  await sendEmail({ to: input.email, ...doorstepAlertConfirmEmail(input.district, link(`/api/doorstep/alerts/confirm?t=${confirmToken}`), link) })
  return { ok: true as const }
}

export async function confirmAlert(token: string) {
  if (!TOKEN.test(token)) return null
  const [alert] = await db.select().from(doorstepAlert).where(eq(doorstepAlert.confirmToken, token)).limit(1)
  if (!alert || alert.updatedAt.getTime() < Date.now() - CONFIRM_FOR_DAYS * DAY) return null
  const [confirmed] = await db
    .update(doorstepAlert)
    .set({ confirmedAt: alert.confirmedAt ?? new Date(), confirmToken: newToken(), updatedAt: new Date() })
    .where(and(eq(doorstepAlert.id, alert.id), eq(doorstepAlert.confirmToken, token)))
    .returning()
  return confirmed ?? null
}

export async function unsubscribeAlert(token: string) {
  if (!TOKEN.test(token)) return null
  const [deleted] = await db.delete(doorstepAlert).where(eq(doorstepAlert.unsubscribeToken, token)).returning({ district: doorstepAlert.district })
  return deleted ?? null
}

/** Mondays, from the daily cron: one email per confirmed alert whose district has a live warning. */
export async function sendDoorstepAlerts(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1) return null
  const alerts = await db.select().from(doorstepAlert).where(isNotNull(doorstepAlert.confirmedAt))
  if (!alerts.length) return 0
  const warnings = await warningsFor([...new Set(alerts.map(a => a.district))], now)
  let sent = 0
  for (const alert of alerts) {
    const mine = warnings.filter(w => w.district === alert.district)
    if (!mine.length || (alert.lastSentAt && now.getTime() - alert.lastSentAt.getTime() < 6 * DAY)) continue
    if (await sendEmail({ to: alert.email, ...doorstepWarningEmail(alert.district, mine.map(w => w.text), link, `/api/doorstep/alerts/unsubscribe?t=${alert.unsubscribeToken}`) })) {
      await db.update(doorstepAlert).set({ lastSentAt: now }).where(eq(doorstepAlert.id, alert.id))
      sent++
    }
  }
  return sent
}

/** Daily, from the cron: reports are kept for 90 days, then deleted. */
export async function deleteOldReports(now = new Date()) {
  const removed = await db.delete(doorstepReport).where(lt(doorstepReport.createdAt, new Date(now.getTime() - KEEP_DAYS * DAY))).returning({ id: doorstepReport.id })
  return removed.length
}

// ---------- For the team ----------

export async function staffReports() {
  const [reports, districts] = await Promise.all([
    db.select({ id: doorstepReport.id, district: doorstepReport.district, offer: doorstepReport.offer, tactics: doorstepReport.tactics, note: doorstepReport.note, hidden: doorstepReport.hidden, createdAt: doorstepReport.createdAt }).from(doorstepReport).orderBy(desc(doorstepReport.createdAt)).limit(200),
    db.select().from(doorstepDistrict),
  ])
  return {
    reports: reports.map(r => ({ ...r, offer: OFFERS[r.offer as Offer]?.label ?? r.offer, tactics: r.tactics.map(t => TACTICS[t as Tactic]?.label ?? t), createdAt: r.createdAt.toISOString() })),
    warnings: await warningsFor(),
    told: Object.fromEntries(districts.filter(d => d.toldTradingStandardsAt).map(d => [d.district, d.toldTradingStandardsAt!.toISOString()])),
  }
}

export async function setHidden(id: unknown, hidden: unknown) {
  if (!Number.isInteger(id) || typeof hidden !== 'boolean') return false
  const updated = await db.update(doorstepReport).set({ hidden }).where(eq(doorstepReport.id, id as number)).returning({ id: doorstepReport.id })
  return updated.length > 0
}

export async function markTold(rawDistrict: unknown) {
  const district = normaliseDistrict(rawDistrict)
  if (!DISTRICT.test(district)) return false
  await db
    .insert(doorstepDistrict)
    .values({ district, toldTradingStandardsAt: new Date() })
    .onConflictDoUpdate({ target: doorstepDistrict.district, set: { toldTradingStandardsAt: new Date(), updatedAt: new Date() } })
  return true
}

/** For the Monday growth advisor: reports this week by district and offer, and the live warnings. Totals only. */
export async function doorstepSummary(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * DAY)
  const byArea = await db
    .select({ district: doorstepReport.district, offer: doorstepReport.offer, reports: count() })
    .from(doorstepReport)
    .where(and(eq(doorstepReport.hidden, false), gte(doorstepReport.createdAt, weekAgo)))
    .groupBy(doorstepReport.district, doorstepReport.offer)
    .orderBy(sql`count(*) desc`)
    .limit(10)
  const [{ alerts }] = await db.select({ alerts: count() }).from(doorstepAlert).where(isNotNull(doorstepAlert.confirmedAt))
  return {
    reportsLast7Days: byArea.map(r => ({ district: r.district, offer: OFFERS[r.offer as Offer]?.label ?? r.offer, reports: r.reports })),
    liveWarnings: (await warningsFor(undefined, now)).map(w => w.text),
    areaAlertSubscribers: alerts,
  }
}
