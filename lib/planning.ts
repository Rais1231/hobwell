import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, gte, inArray, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { planningApproval, tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { planningDigestEmail } from '@/lib/email-templates'

// Home projects granted planning permission near Hobwell's trades: extensions, lofts, garage conversions and the
// like, weeks before the homeowner hires anyone. Trades get a Monday email of what was approved in their areas,
// as counts and kinds of project by postcode district. Never the address: these are private homes, and the point
// is to show where work is coming, not to send anyone knocking on doors.
//
// Source: UK PlanIt (planit.org.uk), which reads council planning registers. Its guidelines, followed here: run
// overnight, at most one request a minute and a few hundred a day, with a contact address in the User-Agent. One
// council per night, each looking back 14 days, covers every council every few days with room to spare. PlanIt is
// one person's free service, so everything here fails quietly if it's unavailable.

const AUTHORITIES = ['Buckinghamshire', 'Windsor', 'Slough', 'Reading', 'Oxford']
const USER_AGENT = 'Hobwell/1.0 (+https://hobwell.co.uk; hello@hobwell.co.uk)'
const LOOKBACK_DAYS = 14
const KEEP_DAYS = 180
const DAY = 86_400_000

// The kinds of project, most specific first. A householder application can be several at once.
const KINDS: [string, RegExp][] = [
  ['Loft conversion', /\bloft\b|\bdormer|roof extension|hip[- ]to[- ]gable/i],
  ['Garage conversion', /garage conversion|conver(?:t|sion of) (?:the |an |existing )?(?:integral |attached )?garage/i],
  ['Two-storey extension', /two[- ]storey|first[- ]floor (?:side |rear )?extension/i],
  ['Single-storey extension', /single[- ]storey|ground[- ]floor (?:side |rear )?extension/i],
  ['Outbuilding or garden room', /outbuilding|garden (?:room|office|studio)|summer ?house|annex/i],
  ['Conservatory or orangery', /conservatory|orangery/i],
  ['Porch', /\bporch\b/i],
  ['Basement', /basement|cellar/i],
]
const HOME = /householder|extension|loft|dormer|garage conversion|outbuilding|garden room|annex|porch|conservatory|orangery|basement/i
const NOT_HOME = /\bdwellings\b|\bflats\b|change of use|telecom|antenna|mast\b|advertisement|\bcommercial\b|\bwarehouse\b|\bretail\b/i

export function kindsOf(description: string) {
  if (!HOME.test(description) || NOT_HOME.test(description)) return []
  const kinds = KINDS.filter(([, pattern]) => pattern.test(description)).map(([label]) => label)
  return kinds.length ? kinds : /extension/i.test(description) ? ['Extension'] : ['Other home alterations']
}

const outward = (postcode?: string | null) => {
  const compact = (postcode ?? '').toUpperCase().replace(/\s+/g, '')
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(compact) ? compact.slice(0, -3) : null
}

type PlanItRecord = { name?: string; description?: string | null; postcode?: string | null; decided_date?: string | null }

/** One council's home projects approved in the last LOOKBACK_DAYS. Throws if PlanIt can't be read. */
export async function fetchApprovals(authority: string) {
  const params = new URLSearchParams({ auth: authority, decided: String(LOOKBACK_DAYS), app_state: 'Permitted', app_size: 'Small', pg_sz: '500', compress: 'on', select: 'name,description,postcode,decided_date' })
  const res = await fetch(`https://www.planit.org.uk/api/applics/json?${params}`, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(50_000) })
  if (!res.ok) throw new Error(`PlanIt ${res.status}`)
  const data = (await res.json()) as { records?: PlanItRecord[]; error?: string }
  if (data.error) throw new Error(`PlanIt: ${data.error}`)
  const rows: (typeof planningApproval.$inferInsert)[] = []
  for (const r of data.records ?? []) {
    const district = outward(r.postcode)
    const kinds = kindsOf(r.description ?? '')
    if (!r.name || !district || !kinds.length || !r.decided_date || !/^\d{4}-\d{2}-\d{2}$/.test(r.decided_date)) continue
    rows.push({ id: r.name.slice(0, 200), authority, district, kinds, decided: r.decided_date })
  }
  return rows
}

/** Nightly: one council, in turn. Stores what's new and drops what's old. */
export async function runPlanningIngest(now = new Date()) {
  const authority = AUTHORITIES[Math.floor(now.getTime() / DAY) % AUTHORITIES.length]
  const rows = await fetchApprovals(authority)
  if (rows.length) {
    await db
      .insert(planningApproval)
      .values(rows)
      .onConflictDoUpdate({ target: planningApproval.id, set: { district: sql`excluded.district`, kinds: sql`excluded.kinds`, decided: sql`excluded.decided`, fetchedAt: new Date() } })
  }
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY).toISOString().slice(0, 10)
  await db.delete(planningApproval).where(lt(planningApproval.decided, cutoff))
  return { authority, stored: rows.length }
}

export type PlanningSummary = { total: number; byKind: { kind: string; count: number }[]; byDistrict: { district: string; count: number }[]; recent: { kind: string; district: string; decided: string }[] }

/** Approved home projects in these districts since a date: counts only, newest first. */
export async function planningSummary(districts: string[], sinceIso: string): Promise<PlanningSummary> {
  if (!districts.length) return { total: 0, byKind: [], byDistrict: [], recent: [] }
  const rows = await db
    .select({ district: planningApproval.district, kinds: planningApproval.kinds, decided: planningApproval.decided })
    .from(planningApproval)
    .where(and(inArray(planningApproval.district, districts), gte(planningApproval.decided, sinceIso)))
    .orderBy(sql`${planningApproval.decided} desc`)
    .limit(500)
  const count = <T extends string>(values: T[]) => [...values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<T, number>())].sort((a, b) => b[1] - a[1])
  return {
    total: rows.length,
    byKind: count(rows.flatMap(r => r.kinds)).map(([kind, n]) => ({ kind, count: n })),
    byDistrict: count(rows.map(r => r.district)).map(([district, n]) => ({ district, count: n })),
    recent: rows.slice(0, 15).map(r => ({ kind: r.kinds[0] ?? 'Home project', district: r.district, decided: r.decided })),
  }
}

const tokenFor = (userId: string) => createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? '').update(`planning-unsubscribe:${userId}`).digest('base64url').slice(0, 32)

export function planningUnsubscribeValid(userId: string, token: string) {
  if (!process.env.BETTER_AUTH_SECRET || !userId || !token) return false
  const expected = Buffer.from(tokenFor(userId))
  const given = Buffer.from(token)
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export async function unsubscribePlanning(userId: string) {
  await db.update(tradeAccount).set({ planningEmails: false, updatedAt: new Date() }).where(eq(tradeAccount.userId, userId))
}

/** Mondays: each trade with planning emails on gets the past week's approvals in its areas, if there were any. */
export async function sendPlanningDigests(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1 || !process.env.BETTER_AUTH_SECRET) return null
  const since = new Date(now.getTime() - 7 * DAY).toISOString().slice(0, 10)
  const trades = await db
    .select({ userId: tradeAccount.userId, businessName: tradeAccount.businessName, areas: tradeAccount.areas, email: user.email })
    .from(tradeAccount)
    .innerJoin(user, eq(user.id, tradeAccount.userId))
    .where(and(eq(tradeAccount.planningEmails, true), eq(tradeAccount.companyBlocked, false)))
  let sent = 0
  for (const t of trades) {
    if (!t.areas.length || !t.email) continue
    const summary = await planningSummary(t.areas, since)
    if (!summary.total) continue
    const unsubscribe = link(`/api/planning/unsubscribe?u=${encodeURIComponent(t.userId)}&t=${tokenFor(t.userId)}`)
    if (await sendEmail({ to: t.email, ...planningDigestEmail({ businessName: t.businessName, summary }, link, unsubscribe) })) sent++
  }
  return sent
}
