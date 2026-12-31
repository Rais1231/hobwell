import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, asc, count, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import { getLiveProfile, getOfficersOrNull, getProfile, normaliseNumber, type CompanyProfile } from '@/lib/check/companies-house'
import { niceName } from '@/lib/check/public-report'
import { standingFrom } from '@/lib/check/standing'
import { db } from '@/lib/db'
import { companyAlert } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { companyAlertChangeEmail, companyAlertConfirmEmail } from '@/lib/email-templates'
import { pingIndexNow } from '@/lib/indexnow'
import { recordIdForCompany } from '@/lib/open-standard'
import { latestPetition } from '@/lib/gazette'

// Company status alerts (/tools/company-watch). Anyone can watch a UK company: a builder holding their deposit,
// a supplier, a client. An hourly check of the live Companies House register (app/api/cron/company-alerts) emails them if it changes for the worse or
// better: insolvency, a strike-off proposal, dissolution, overdue accounts, or recovering from any of these. Also
// director appointments and resignations, and a move of registered office.
//
// Nothing is sent until the address confirms. Each email links to an unsubscribe page (one press deletes the alert) and
// carries a one-click List-Unsubscribe header for mail apps.

const DAY = 86_400_000
const CONFIRM_FOR_DAYS = 7
const MAX_PER_EMAIL = 10
// Companies House allows 600 requests per 5 minutes, shared with the daily business check (200). Each company costs
// two requests (profile and officers) once per run however many people watch it; the longest-unchecked go first.
const COMPANIES_PER_RUN = 150
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/
const newToken = () => randomBytes(24).toString('base64url')

type Snapshot = { status: string; insolvency: boolean; accountsOverdue: boolean; reason: string | null }
function snapshot(profile: CompanyProfile): Snapshot {
  const standing = standingFrom(profile)
  return { status: standing.status, insolvency: Boolean(profile.has_insolvency_history), accountsOverdue: Boolean(profile.accounts?.overdue), reason: standing.reason }
}

/**
 * The registered office, as a key to compare day to day, and the town and postcode district to show. Never the
 * full address in an email: a small company's registered office is often a director's home.
 */
function officeKey(profile: CompanyProfile) {
  const a = profile.registered_office_address
  if (!a) return null
  const key = [a.premises, a.address_line_1, a.address_line_2, a.locality, a.postal_code].map(p => (p ?? '').trim().toUpperCase()).join('|')
  if (!key.replace(/\|/g, '')) return null
  const district = a.postal_code?.trim().toUpperCase().split(/\s+/)[0]
  return { key, area: [a.locality?.trim(), district].filter(Boolean).join(', ') || null }
}

/** "SMITH, John Paul" (the register's style) as "John Paul Smith". */
function personName(raw: string) {
  const [surname, given] = raw.split(',').map(s => s.trim())
  const title = (s: string) => s.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase())
  return given ? `${title(given)} ${title(surname)}` : title(raw)
}

export function parseCompanyAlert(body: Record<string, unknown> | null) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : ''
  const number = typeof body?.number === 'string' ? normaliseNumber(body.number.slice(0, 20)) : null
  if (!EMAIL.test(email) || !number) return null
  return { email, number }
}

/** Starts an alert and sends the confirmation email. Says "not-found" for numbers that aren't on the register. */
export async function requestCompanyAlert(input: { email: string; number: string }, link: (path: string) => string): Promise<{ ok: true; name: string } | { ok: false; reason: string }> {
  const profile = await getProfile(input.number).catch(() => null)
  if (!profile?.ok) return { ok: false, reason: 'not-found' }
  const [{ watching }] = await db.select({ watching: count() }).from(companyAlert).where(eq(companyAlert.email, input.email))
  const [existing] = await db.select().from(companyAlert).where(and(eq(companyAlert.email, input.email), eq(companyAlert.number, input.number))).limit(1)
  if (!existing && watching >= MAX_PER_EMAIL) return { ok: false, reason: 'too-many' }

  const name = niceName(profile.data.company_name)
  const now = snapshot(profile.data)
  const checkedOnHobwell = await recordIdForCompany(input.number).then(Boolean).catch(() => null)
  const confirmToken = newToken()
  if (existing) {
    await db.update(companyAlert).set({ confirmToken, updatedAt: new Date() }).where(eq(companyAlert.id, existing.id))
  } else {
    await db
      .insert(companyAlert)
      .values({ email: input.email, number: input.number, name, lastStatus: now.status, lastInsolvency: now.insolvency, lastAccountsOverdue: now.accountsOverdue, lastHobwellChecked: checkedOnHobwell, confirmToken, unsubscribeToken: newToken() })
      .onConflictDoNothing()
  }
  await sendEmail({ to: input.email, ...companyAlertConfirmEmail({ name, number: input.number, reason: now.reason }, link(`/api/company-alerts/confirm?t=${confirmToken}`), link) })
  return { ok: true, name }
}

/** The link in the confirmation email. Links older than a week stop working. */
export async function confirmCompanyAlert(token: string) {
  if (!TOKEN.test(token)) return null
  const [alert] = await db.select().from(companyAlert).where(eq(companyAlert.confirmToken, token)).limit(1)
  if (!alert || alert.updatedAt.getTime() < Date.now() - CONFIRM_FOR_DAYS * DAY) return null
  const [confirmed] = await db
    .update(companyAlert)
    .set({ confirmedAt: alert.confirmedAt ?? new Date(), confirmToken: newToken(), updatedAt: new Date() })
    .where(and(eq(companyAlert.id, alert.id), eq(companyAlert.confirmToken, token)))
    .returning()
  return confirmed ?? null
}

/** One click from any alert email. The alert is deleted, not just switched off. */
export async function unsubscribeCompanyAlert(token: string) {
  if (!TOKEN.test(token)) return null
  const [deleted] = await db.delete(companyAlert).where(eq(companyAlert.unsubscribeToken, token)).returning({ name: companyAlert.name })
  return deleted ?? null
}

/** Hourly (and in the daily run): re-reads the live register for watched companies and emails each watcher about any change. */
export async function checkCompanyAlerts(link: (path: string) => string) {
  const due = await db
    .select({ number: companyAlert.number, oldest: sql<Date>`min(coalesce(${companyAlert.lastCheckedAt}, ${companyAlert.createdAt}))` })
    .from(companyAlert)
    .where(isNotNull(companyAlert.confirmedAt))
    .groupBy(companyAlert.number)
    .orderBy(asc(sql`min(coalesce(${companyAlert.lastCheckedAt}, ${companyAlert.createdAt}))`))
    .limit(COMPANIES_PER_RUN)
  let checked = 0
  let emailed = 0
  const changed: string[] = []
  for (const { number } of due) {
    const profile = await getLiveProfile(number).catch(() => null)
    // Companies House unreachable or the company gone from the register: try again tomorrow, change nothing.
    if (!profile?.ok) continue
    checked++
    const now = snapshot(profile.data)
    const office = officeKey(profile.data)
    // Null when Companies House didn't answer: then directors are left as they were, never reported as changed.
    const directors = await getOfficersOrNull(number)
      .then(list => (list ? list.filter(o => !o.resigned_on && /director/.test(o.officer_role)).map(o => personName(o.name)).sort() : null))
      .catch(() => null)
    // Null when it couldn't be read: then it's left as it was, never reported as changed.
    const checkedOnHobwell = await recordIdForCompany(number).then(Boolean).catch(() => null)
    const petition = await latestPetition(number)
    const watchers = await db.select().from(companyAlert).where(and(eq(companyAlert.number, number), isNotNull(companyAlert.confirmedAt)))
    for (const w of watchers) {
      const changes: string[] = []
      if (w.lastHobwellChecked === false && checkedOnHobwell === true) changes.push('It’s now checked on Hobwell: its ID and insurance have been confirmed. Its company check shows the details.')
      if (w.lastStatus !== now.status) changes.push(now.reason ? `It now ${now.reason}.` : 'It’s now shown as active and trading normally again.')
      if (!w.lastInsolvency && now.insolvency) changes.push('An insolvency history has been added to its record.')
      if (!w.lastAccountsOverdue && now.accountsOverdue) changes.push('Its accounts are now overdue at Companies House.')
      if (w.lastAccountsOverdue && !now.accountsOverdue) changes.push('Its overdue accounts have now been filed.')
      if (w.lastOffice && office && w.lastOffice !== office.key) changes.push(`Its registered office has moved${office.area ? `, to ${office.area}` : ''}.`)
      if (w.lastDirectors && directors) {
        for (const name of directors.filter(d => !w.lastDirectors!.includes(d))) changes.push(`${name} has been appointed as a director.`)
        for (const name of w.lastDirectors.filter(d => !directors.includes(d))) changes.push(`${name} is no longer a director.`)
      }
      const newPetition = Boolean(petition && w.lastPetition !== null && w.lastPetition !== petition.id)
      if (newPetition && petition) changes.unshift(`A petition to wind up the company was published in The Gazette on ${petition.published}. A creditor has asked the court to close it. Hold off further payments and ask the company about it. The notice: ${petition.url}`)
      if (changes.length) {
        if (!changed.includes(number)) changed.push(number)
        const unsubscribePath = `/api/company-alerts/unsubscribe?t=${w.unsubscribeToken}`
        await sendEmail({ to: w.email, ...companyAlertChangeEmail({ name: w.name, number, changes, serious: Boolean(now.reason) || now.insolvency || newPetition }, link, unsubscribePath), unsubscribeUrl: link(unsubscribePath) })
        emailed++
      }
    }
    await db
      .update(companyAlert)
      .set({ lastStatus: now.status, lastInsolvency: now.insolvency, lastAccountsOverdue: now.accountsOverdue, lastPetition: petition?.id ?? '', ...(office ? { lastOffice: office.key } : {}), ...(directors ? { lastDirectors: directors } : {}), ...(checkedOnHobwell === null ? {} : { lastHobwellChecked: checkedOnHobwell }), lastCheckedAt: new Date() })
      .where(inArray(companyAlert.id, watchers.map(w => w.id).concat(-1)))
  }
  // Their /check pages now show the new status: one IndexNow ping for the lot.
  await pingIndexNow(changed.map(number => `/check/${number}`))
  return { checked, emailed }
}
