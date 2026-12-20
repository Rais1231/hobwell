import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, count, eq, isNotNull, isNull, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { dateReminder } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { dateReminderConfirmEmail, dateReminderEmail } from '@/lib/email-templates'

// Email reminders for the dates the law sets: a landlord's gas safety check, EICR and EPC (/tools/landlord-compliance)
// and Making Tax Digital deadlines (/tools/mtd-check). The server works out every date again from what was entered,
// never trusting dates from the browser. Double opt-in, one-click unsubscribe that deletes everything, sent once.

const DAY = 86_400_000
const CONFIRM_FOR_DAYS = 7
const MAX_PER_EMAIL = 10
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const ISO = /^\d{4}-\d{2}-\d{2}$/
const newToken = () => randomBytes(24).toString('base64url')
const today = () => new Date().toISOString().slice(0, 10)

function addMonths(iso: string, months: number) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}
const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10)
const validDate = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v)) && v >= '2000-01-01' && v <= addMonths(today(), 1)

type Planned = { kind: string; label: string; dueOn: string; remindOn: string }

/** The reminders a sign-up asks for, worked out on the server. Only future ones are kept. */
export function planReminders(body: Record<string, unknown> | null): { email: string; reminders: Planned[] } | null {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : ''
  if (!EMAIL.test(email)) return null
  const now = today()
  const reminders: Planned[] = []
  if (body?.tool === 'landlord') {
    if (validDate(body.gas)) { const due = addMonths(body.gas, 12); reminders.push({ kind: 'gas', label: 'Gas safety check', dueOn: due, remindOn: addMonths(body.gas, 10) }) }
    if (validDate(body.eicr)) {
      const standard = addMonths(body.eicr, 60)
      const due = validDate(body.eicrNext) && body.eicrNext < standard && body.eicrNext > body.eicr ? body.eicrNext : standard
      reminders.push({ kind: 'eicr', label: 'Electrical safety report (EICR)', dueOn: due, remindOn: addMonths(due, -2) })
    }
    if (validDate(body.epc)) { const due = addMonths(body.epc, 120); reminders.push({ kind: 'epc', label: 'EPC renewal', dueOn: due, remindOn: addMonths(due, -3) }) }
  } else if (body?.tool === 'mtd') {
    const year = Number(body.startYear)
    if (![2026, 2027, 2028].includes(year)) return null
    const deadlines: [string, string][] = [
      [`${year}-08-07`, `quarterly update (6 April to 5 July ${year})`],
      [`${year}-11-07`, `quarterly update (to 5 October ${year})`],
      [`${year + 1}-02-07`, `quarterly update (to 5 January ${year + 1})`],
      [`${year + 1}-05-07`, `quarterly update (to 5 April ${year + 1})`],
      [`${year + 2}-01-31`, `final declaration for ${year} to ${year + 1}`],
    ]
    for (const [due, what] of deadlines) reminders.push({ kind: 'mtd', label: `Making Tax Digital ${what}`, dueOn: due, remindOn: addDays(due, -14) })
  } else {
    return null
  }
  // A reminder date already passed is sent at the next daily run, as long as the due date hasn't.
  const upcoming = reminders.filter(r => r.dueOn > now).map(r => ({ ...r, remindOn: r.remindOn < now ? now : r.remindOn }))
  return { email, reminders: upcoming }
}

export async function requestReminders(input: { email: string; reminders: Planned[] }, link: (path: string) => string): Promise<{ ok: true; count: number } | { ok: false; reason: string }> {
  if (!input.reminders.length) return { ok: false, reason: 'nothing-upcoming' }
  const [{ existing }] = await db.select({ existing: count() }).from(dateReminder).where(eq(dateReminder.email, input.email))
  if (existing + input.reminders.length > MAX_PER_EMAIL) return { ok: false, reason: 'too-many' }
  const confirmToken = newToken()
  const unsubscribeToken = newToken()
  await db.insert(dateReminder).values(input.reminders.map(r => ({ ...r, email: input.email, confirmToken, unsubscribeToken })))
  await sendEmail({ to: input.email, ...dateReminderConfirmEmail(input.reminders, link(`/api/date-reminders/confirm?t=${confirmToken}`), link) })
  return { ok: true, count: input.reminders.length }
}

/** The link in the confirmation email. Older than a week, or already used, and it does nothing. */
export async function confirmReminders(token: string) {
  if (!TOKEN.test(token)) return null
  const rows = await db.select().from(dateReminder).where(and(eq(dateReminder.confirmToken, token), isNull(dateReminder.confirmedAt)))
  if (!rows.length || rows[0].createdAt.getTime() < Date.now() - CONFIRM_FOR_DAYS * DAY) return null
  await db.update(dateReminder).set({ confirmedAt: new Date() }).where(eq(dateReminder.confirmToken, token))
  return rows
}

/** One click from any reminder email: deletes every reminder from that sign-up. */
export async function unsubscribeReminders(token: string) {
  if (!TOKEN.test(token)) return 0
  const removed = await db.delete(dateReminder).where(eq(dateReminder.unsubscribeToken, token)).returning({ id: dateReminder.id })
  return removed.length
}

/** Daily: send each confirmed reminder whose day has come, once. Clears out unconfirmed sign-ups after a week. */
export async function sendDateReminders(link: (path: string) => string) {
  const due = await db
    .select()
    .from(dateReminder)
    .where(and(isNotNull(dateReminder.confirmedAt), isNull(dateReminder.sentAt), lte(dateReminder.remindOn, today())))
    .limit(500)
  let sent = 0
  for (const r of due) {
    // Claim it first, so an overlapping run can't send it twice.
    const [claimed] = await db.update(dateReminder).set({ sentAt: new Date() }).where(and(eq(dateReminder.id, r.id), isNull(dateReminder.sentAt))).returning({ id: dateReminder.id })
    if (!claimed) continue
    const ok = await sendEmail({ to: r.email, ...dateReminderEmail(r, link, `/api/date-reminders/unsubscribe?t=${r.unsubscribeToken}`) })
    if (ok) sent++
    // Not sent (email down, or a bad address): release it so tomorrow's run tries again, until the due date passes.
    else if (r.dueOn > today()) await db.update(dateReminder).set({ sentAt: null }).where(eq(dateReminder.id, r.id))
  }
  await db.delete(dateReminder).where(and(isNull(dateReminder.confirmedAt), lte(dateReminder.createdAt, new Date(Date.now() - CONFIRM_FOR_DAYS * DAY))))
  return sent
}
