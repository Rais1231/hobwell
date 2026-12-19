import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, asc, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { reminder, reminderPref, tradeAccount, tradeCredential, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { remindersEmail } from '@/lib/email-templates'

type Result<T> = { ok: true; value: T } | { ok: false; reason: string }
const fail = (reason: string) => ({ ok: false as const, reason })

export const MAX_REMINDERS = 150
// Overdue check-ins get a gentle nudge again after this many days, until they're done or removed.
const RENUDGE_DAYS = 14
const DAY = 86_400_000

/** Today's date in the UK, as YYYY-MM-DD, so "due today" means the same thing as on a calendar here. */
export function ukToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
const isoDate = /^\d{4}-\d{2}-\d{2}$/
function addMonths(day: string, months: number) {
  const [y, m, d] = day.split('-').map(Number)
  const target = new Date(Date.UTC(y, m - 1 + months, 1))
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(d, last))
  return target.toISOString().slice(0, 10)
}
const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)

export type ReminderInput = { title: string; notes: string | null; dueOn: string; repeatMonths: number | null }

/** Validates one check-in from the browser. Only these four fields are ever accepted. */
export function parseReminder(raw: unknown): Result<ReminderInput> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('bad-reminder')
  const r = raw as Record<string, unknown>
  const title = typeof r.title === 'string' ? r.title.replace(/\s+/g, ' ').trim() : ''
  if (title.length < 2 || title.length > 140) return fail('bad-title')
  const notes = typeof r.notes === 'string' && r.notes.trim() ? r.notes.trim().slice(0, 400) : null
  const dueOn = typeof r.dueOn === 'string' && isoDate.test(r.dueOn) && !Number.isNaN(Date.parse(`${r.dueOn}T00:00:00Z`)) ? r.dueOn : null
  if (!dueOn) return fail('bad-date')
  const today = ukToday()
  if (dueOn < addMonths(today, -12) || dueOn > addMonths(today, 60)) return fail('bad-date')
  let repeatMonths: number | null = null
  if (r.repeatMonths != null && r.repeatMonths !== '') {
    const n = Number(r.repeatMonths)
    if (!Number.isInteger(n) || n < 1 || n > 120) return fail('bad-repeat')
    repeatMonths = n
  }
  return { ok: true, value: { title, notes, dueOn, repeatMonths } }
}

async function prefFor(userId: string) {
  const [existing] = await db.select().from(reminderPref).where(eq(reminderPref.userId, userId)).limit(1)
  if (existing) return existing
  const [created] = await db
    .insert(reminderPref)
    .values({ userId, unsubscribeToken: randomBytes(24).toString('base64url') })
    .onConflictDoNothing()
    .returning()
  return created ?? (await db.select().from(reminderPref).where(eq(reminderPref.userId, userId)).limit(1))[0]
}

export async function listReminders(userId: string) {
  const [rows, pref] = await Promise.all([
    db.select().from(reminder).where(eq(reminder.userId, userId)).orderBy(asc(reminder.dueOn)).limit(MAX_REMINDERS),
    db.select({ emailEnabled: reminderPref.emailEnabled }).from(reminderPref).where(eq(reminderPref.userId, userId)).limit(1),
  ])
  return {
    emails: pref[0]?.emailEnabled ?? true,
    reminders: rows.map(r => ({ id: r.id, kind: r.kind, title: r.title, notes: r.notes, dueOn: r.dueOn, repeatMonths: r.repeatMonths, automatic: Boolean(r.source) })),
  }
}

export async function addReminders(userId: string, kind: 'home' | 'trade', items: ReminderInput[]) {
  await prefFor(userId)
  return db.transaction(async tx => {
    // Locking the person's preference row makes simultaneous adds wait their turn, so the cap and duplicate check hold.
    await tx.select({ userId: reminderPref.userId }).from(reminderPref).where(eq(reminderPref.userId, userId)).for('update')
    const existing = await tx.select({ title: reminder.title, dueOn: reminder.dueOn }).from(reminder).where(eq(reminder.userId, userId))
    // Saving the same plan twice shouldn't double every item: skip ones already there with the same title and date.
    const seen = new Set(existing.map(e => `${e.title}|${e.dueOn}`))
    const fresh = items.filter(i => {
      const key = `${i.title}|${i.dueOn}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    if (existing.length + fresh.length > MAX_REMINDERS) return fail('too-many')
    if (fresh.length) await tx.insert(reminder).values(fresh.map(i => ({ userId, kind, title: i.title, notes: i.notes, dueOn: i.dueOn, repeatMonths: i.repeatMonths })))
    return { ok: true as const, value: { added: fresh.length, skipped: items.length - fresh.length } }
  })
}

/** Done: a repeating check-in moves to its next date (after today); a one-off is cleared. */
export async function completeReminder(userId: string, id: number) {
  const [row] = await db.select().from(reminder).where(and(eq(reminder.id, id), eq(reminder.userId, userId))).limit(1)
  if (!row) return fail('not-found')
  if (!row.repeatMonths) {
    await db.delete(reminder).where(and(eq(reminder.id, id), eq(reminder.userId, userId)))
    return { ok: true as const, value: { next: null } }
  }
  const today = ukToday()
  let next = addMonths(row.dueOn, row.repeatMonths)
  while (next <= today) next = addMonths(next, row.repeatMonths)
  await db.update(reminder).set({ dueOn: next, lastSentOn: null, updatedAt: new Date() }).where(and(eq(reminder.id, id), eq(reminder.userId, userId)))
  return { ok: true as const, value: { next } }
}

export async function removeReminder(userId: string, id: number) {
  const removed = await db.delete(reminder).where(and(eq(reminder.id, id), eq(reminder.userId, userId))).returning({ id: reminder.id })
  return removed.length ? { ok: true as const, value: true } : fail('not-found')
}

export async function setReminderEmails(userId: string, enabled: boolean) {
  await prefFor(userId)
  await db.update(reminderPref).set({ emailEnabled: enabled, updatedAt: new Date() }).where(eq(reminderPref.userId, userId))
}

/** One-click unsubscribe from a reminder email. The token is random and only ever in that person's emails. */
export async function unsubscribeByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return false
  const updated = await db.update(reminderPref).set({ emailEnabled: false, updatedAt: new Date() }).where(eq(reminderPref.unsubscribeToken, token)).returning({ userId: reminderPref.userId })
  return updated.length > 0
}

/** Tradespeople: a nudge 30 days before a checked credential expires. Each expiry date is only ever added once. */
export async function syncCredentialReminders() {
  const today = ukToday()
  const soon = await db
    .select({ userId: tradeCredential.userId, type: tradeCredential.type, expiresOn: tradeCredential.expiresOn })
    .from(tradeCredential)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeCredential.userId))
    .where(and(eq(tradeCredential.status, 'verified'), gte(tradeCredential.expiresOn, today), lte(tradeCredential.expiresOn, addDays(today, 30))))
  for (const c of soon) {
    const label = CREDENTIALS[c.type as CredentialType]?.label ?? c.type
    const when = new Date(`${c.expiresOn}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    await db
      .insert(reminder)
      .values({ userId: c.userId, kind: 'trade', title: `Renew your ${label.toLowerCase()}`, notes: `It expires on ${when}. Add the renewed one on your dashboard so jobs keep coming.`, dueOn: today, source: `credential:${c.type}:${c.expiresOn}` })
      .onConflictDoNothing()
  }
  return soon.length
}

/**
 * Sends each person one email listing their check-ins that are due. Rows are claimed (last_sent_on set) before
 * sending, so a retried cron never sends the same nudge twice; if the email fails, the claim is released.
 */
export async function sendDueReminders(link: (path: string) => string) {
  const today = ukToday()
  const optedOut = db.select({ userId: reminderPref.userId }).from(reminderPref).where(eq(reminderPref.emailEnabled, false))
  // Sign-in doesn't require a confirmed email, so only send people's own text to addresses they've proved they own.
  const confirmed = db.select({ id: user.id }).from(user).where(eq(user.emailVerified, true))
  const claimed = await db
    .update(reminder)
    .set({ lastSentOn: today })
    .where(
      and(
        lte(reminder.dueOn, today),
        or(isNull(reminder.lastSentOn), sql`${reminder.lastSentOn} < ${reminder.dueOn}`, lte(reminder.lastSentOn, addDays(today, -RENUDGE_DAYS))),
        sql`${reminder.userId} not in (${optedOut})`,
        sql`${reminder.userId} in (${confirmed})`,
      ),
    )
    .returning()
  if (!claimed.length) return { reminded: 0, items: 0 }

  const byUser = new Map<string, typeof claimed>()
  for (const r of claimed) byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r])
  const people = await db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(inArray(user.id, [...byUser.keys()]))

  let reminded = 0
  for (const person of people) {
    const items = byUser.get(person.id)!
    const pref = await prefFor(person.id)
    const trade = items.some(i => i.kind === 'trade')
    const sent = await sendEmail({
      to: person.email,
      ...remindersEmail({ name: person.name }, items.map(i => ({ title: i.title, notes: i.notes, dueOn: i.dueOn, overdue: i.dueOn < today })), link, {
        manage: trade ? '/trade#checkins' : '/account#checkins',
        unsubscribe: `/api/reminders/unsubscribe?t=${pref.unsubscribeToken}`,
      }),
    })
    if (sent) reminded++
    else await db.update(reminder).set({ lastSentOn: null }).where(inArray(reminder.id, items.map(i => i.id)))
  }
  return { reminded, items: claimed.length }
}
