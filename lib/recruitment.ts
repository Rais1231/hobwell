import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, arrayContains, eq, gte, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import { SERVICES } from '@/lib/credentials'
import { db } from '@/lib/db'
import { jobAlert, jobBrief, tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { jobAlertConfirmEmail, jobAlertEmail, staffDemandEmail, staffSignupEmail } from '@/lib/email-templates'
import { describeSource } from '@/lib/signup-source'

// Real demand recruits supply, without cold outreach: staff see where jobs are waiting, the public page shows the
// same counts, and tradespeople who asked for alerts hear about new ones. Only a service and a postcode district
// ever leave this file, never a customer's name, words or address.

const DAY = 86_400_000
const WINDOW_DAYS = 14
const CONFIRM_FOR_DAYS = 7
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const MAX_DISTRICTS = 20
const newToken = () => randomBytes(24).toString('base64url')

export type Demand = { service: string; outward: string; count: number; oldest: Date }

/** Briefs from the last two weeks that no checked professional was free for, counted by service and district. */
export async function unmatchedDemand(): Promise<Demand[]> {
  const rows = await db
    .select({ service: jobBrief.service, outward: jobBrief.outward, count: sql<number>`count(*)::int`, oldest: sql<Date>`min(${jobBrief.createdAt})` })
    .from(jobBrief)
    .where(and(eq(jobBrief.status, 'unmatched'), gte(jobBrief.createdAt, new Date(Date.now() - WINDOW_DAYS * DAY))))
    .groupBy(jobBrief.service, jobBrief.outward)
  return rows.map(r => ({ ...r, oldest: new Date(r.oldest) })).sort((a, b) => b.count - a.count || a.outward.localeCompare(b.outward))
}

export type AlertInput = { email: string; service: string; districts: string[] }

/** Checks a sign-up and normalises it. Returns null when anything is out of bounds. */
export function parseAlert(body: Record<string, unknown> | null): AlertInput | null {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const service = typeof body?.service === 'string' ? body.service : ''
  const raw = Array.isArray(body?.districts) ? body.districts : typeof body?.districts === 'string' ? body.districts.split(/[\s,]+/) : []
  const districts = [...new Set(raw.map(d => (typeof d === 'string' ? d.trim().toUpperCase() : '')).filter(Boolean))]
  if (!EMAIL.test(email) || email.length > 254) return null
  if (!(SERVICES as readonly string[]).includes(service)) return null
  if (!districts.length || districts.length > MAX_DISTRICTS || districts.some(d => !DISTRICT.test(d))) return null
  return { email, service, districts }
}

/**
 * Saves a sign-up and emails a confirmation link. The reply never says whether the address was already signed up,
 * and someone else entering your address can't change your areas: new areas wait until your inbox confirms them.
 */
export async function requestAlert(input: AlertInput, link: (path: string) => string) {
  const [existing] = await db.select().from(jobAlert).where(and(eq(jobAlert.email, input.email), eq(jobAlert.service, input.service))).limit(1)
  let confirmToken = newToken()
  if (!existing) {
    // Two sign-ups for the same email and service can arrive at once. On a clash, the row the other request created
    // keeps its token and both requests email that same saved token, so every link sent works. New areas apply
    // directly to an unconfirmed alert; on a confirmed one they wait, as below, until that address confirms them.
    const [saved] = await db
      .insert(jobAlert)
      .values({ email: input.email, service: input.service, districts: input.districts, confirmToken, unsubscribeToken: newToken() })
      .onConflictDoUpdate({
        target: [jobAlert.email, jobAlert.service],
        set: {
          confirmToken: sql`COALESCE(${jobAlert.confirmToken}, excluded.confirm_token)`,
          districts: sql`CASE WHEN ${jobAlert.confirmedAt} IS NULL THEN excluded.districts ELSE ${jobAlert.districts} END`,
          pendingDistricts: sql`CASE WHEN ${jobAlert.confirmedAt} IS NULL THEN ${jobAlert.pendingDistricts} ELSE excluded.districts END`,
          updatedAt: new Date(),
        },
      })
      .returning({ confirmToken: jobAlert.confirmToken })
    if (saved?.confirmToken) confirmToken = saved.confirmToken
  } else if (existing.confirmedAt) {
    await db.update(jobAlert).set({ pendingDistricts: input.districts, confirmToken, updatedAt: new Date() }).where(eq(jobAlert.id, existing.id))
  } else {
    await db.update(jobAlert).set({ districts: input.districts, confirmToken, updatedAt: new Date() }).where(eq(jobAlert.id, existing.id))
  }
  await sendEmail({ to: input.email, ...jobAlertConfirmEmail({ service: input.service, districts: input.districts }, link(`/api/job-alerts/confirm?t=${confirmToken}`), link) })
}

/** The link in the confirmation email. Links older than a week stop working. */
export async function confirmAlert(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null
  const [alert] = await db.select().from(jobAlert).where(eq(jobAlert.confirmToken, token)).limit(1)
  if (!alert || alert.updatedAt.getTime() < Date.now() - CONFIRM_FOR_DAYS * DAY) return null
  const [confirmed] = await db
    .update(jobAlert)
    .set({ districts: alert.pendingDistricts ?? alert.districts, pendingDistricts: null, confirmedAt: alert.confirmedAt ?? new Date(), confirmToken: newToken(), updatedAt: new Date() })
    .where(and(eq(jobAlert.id, alert.id), eq(jobAlert.confirmToken, token)))
    .returning()
  return confirmed ?? null
}

/** One click from any alert email. The sign-up is deleted, not just switched off. */
export async function unsubscribeAlert(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return false
  const deleted = await db.delete(jobAlert).where(eq(jobAlert.unsubscribeToken, token)).returning({ id: jobAlert.id })
  return deleted.length > 0
}

// Sign-ups were promised "at most one email a day" (the jobs-waiting page, the confirmation email and the privacy
// page), so every path keeps that limit. 20 hours, so the daily run doesn't drift by a few minutes each day.
const DAILY_GAP_MS = 20 * 3_600_000

/**
 * Tells confirmed sign-ups about new waiting jobs in their areas, at most once a day each. Either for everyone (the
 * daily cron), or straight away for one service and district when a new brief finds no one free
 * (alertNewWaitingJob), so the first job of the day reaches them in minutes rather than the next morning. Each email
 * only counts jobs newer than that sign-up's last email, so the two never repeat a job.
 */
export async function sendJobAlerts(link: (path: string) => string, only?: { service: string; outward: string }) {
  const gap = new Date(Date.now() - DAILY_GAP_MS)
  const due = await db
    .select()
    .from(jobAlert)
    .where(
      and(
        isNotNull(jobAlert.confirmedAt),
        or(isNull(jobAlert.lastSentAt), lt(jobAlert.lastSentAt, gap)),
        only ? and(eq(jobAlert.service, only.service), arrayContains(jobAlert.districts, [only.outward])) : undefined,
      ),
    )
    .limit(1000)
  if (!due.length) return 0
  const waiting = await db
    .select({ service: jobBrief.service, outward: jobBrief.outward, createdAt: jobBrief.createdAt })
    .from(jobBrief)
    .where(and(eq(jobBrief.status, 'unmatched'), gte(jobBrief.createdAt, new Date(Date.now() - WINDOW_DAYS * DAY))))

  let sent = 0
  for (const alert of due) {
    const since = Math.max(alert.lastSentAt?.getTime() ?? 0, alert.confirmedAt!.getTime() - WINDOW_DAYS * DAY)
    const fresh = waiting.filter(job => job.service === alert.service && alert.districts.includes(job.outward) && job.createdAt.getTime() > since)
    if (!fresh.length) continue
    const byDistrict = new Map<string, number>()
    for (const job of fresh) byDistrict.set(job.outward, (byDistrict.get(job.outward) ?? 0) + 1)
    const [claimed] = await db
      .update(jobAlert)
      .set({ lastSentAt: new Date() })
      .where(and(eq(jobAlert.id, alert.id), alert.lastSentAt ? eq(jobAlert.lastSentAt, alert.lastSentAt) : isNull(jobAlert.lastSentAt)))
      .returning({ id: jobAlert.id })
    if (!claimed) continue
    const counts = [...byDistrict].map(([outward, count]) => ({ outward, count })).sort((a, b) => b.count - a.count)
    if (await sendEmail({ to: alert.email, ...jobAlertEmail({ service: alert.service, counts }, link, `/api/job-alerts/unsubscribe?t=${alert.unsubscribeToken}`) })) sent++
  }
  return sent
}

/**
 * Called after a brief is created: if no checked professional was free for it, alert the sign-ups for that service
 * and district now rather than at the next daily run. Never throws: the brief has already been sent.
 */
export async function alertNewWaitingJob(briefRef: string, link: (path: string) => string) {
  try {
    const [brief] = await db.select({ service: jobBrief.service, outward: jobBrief.outward, status: jobBrief.status }).from(jobBrief).where(eq(jobBrief.ref, briefRef)).limit(1)
    if (!brief || brief.status !== 'unmatched') return 0
    return await sendJobAlerts(link, { service: brief.service, outward: brief.outward })
  } catch (error) {
    console.warn('[job-alerts] instant alert failed:', error instanceof Error ? error.message : error)
    return 0
  }
}

/** The moment a new business signs up: one email to each address in HOBWELL_STAFF_EMAILS. Never throws. */
export async function notifyStaffSignup(userId: string, link: (path: string) => string) {
  try {
    const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
    if (!staff.length) return
    const [row] = await db
      .select({ businessName: tradeAccount.businessName, trade: tradeAccount.trade, email: user.email, signupSource: tradeAccount.signupSource })
      .from(tradeAccount)
      .innerJoin(user, eq(user.id, tradeAccount.userId))
      .where(eq(tradeAccount.userId, userId))
      .limit(1)
    if (!row) return
    const email = staffSignupEmail({ ...row, cameFrom: describeSource(row.signupSource) }, link)
    await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  } catch (error) {
    console.warn('[recruitment] sign-up alert not sent:', error instanceof Error ? error.message : error)
  }
}

/** Daily: the team's list of where jobs are waiting, so recruiting goes where customers already are. */
export async function sendStaffDemand(link: (path: string) => string) {
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  if (!staff.length) return 0
  const demand = await unmatchedDemand()
  if (!demand.length) return 0
  const email = staffDemandEmail(demand.slice(0, 40), link)
  const results = await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  return results.filter(Boolean).length
}
