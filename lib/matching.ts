import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { buildReport } from '@/lib/check/report'
import { BAND } from '@/lib/check/signals'
import { and, arrayContains, desc, eq, gte, inArray, isNotNull, isNull, lte, ne, sql } from 'drizzle-orm'
import { BASE_CREDENTIALS, CREDENTIALS, SERVICES, type CredentialType, outwardCode, requirementsFor } from '@/lib/credentials'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, matchFee, tradeAccount, tradeBilling, tradeCredential, user, type AdSource } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { chosenCustomerEmail, chosenTradeEmail, dayBeforeTradeEmail, feeApprovalEmail, followUpEmail, matchedLaterEmail, newJobEmail, quoteReceivedEmail, startDayEmail } from '@/lib/email-templates'
import { bandForJobTotal, chargeMatchFee, liveMode, refundMatchFee } from '@/lib/match-fees'
import { mediaFor } from '@/lib/job-media'
import { sendPushTo } from '@/lib/push'
import { whatsappUsers } from '@/lib/whatsapp'
import { uncheckedClaims } from '@/lib/quote-claims'
import { redactContacts } from '@/lib/redact'

type Result<T> = { ok: true; value: T } | { ok: false; reason: string }
const fail = (reason: string) => ({ ok: false as const, reason })

const MAX_MATCHES = 3
const NO_REPLY_AFTER_DAYS = 7
const NO_REPLY_UNTIL_DAYS = 30
const FOLLOW_UP_AFTER_DAYS = 3
const DAY = 86_400_000
const today = () => new Date().toISOString().slice(0, 10)

// ---------- Credentials ----------

type CredentialRow = typeof tradeCredential.$inferSelect

/** "verified" only when the team has checked it and it hasn't expired. */
export function credentialState(row: CredentialRow) {
  if (row.status !== 'verified') return row.status
  if (row.expiresOn && row.expiresOn < today()) return 'expired'
  return 'verified'
}

const verifiedTypes = (rows: CredentialRow[]) => new Set(rows.filter(row => credentialState(row) === 'verified').map(row => row.type as CredentialType))

/** Staff are listed by email in HOBWELL_STAFF_EMAILS, and must have confirmed that email. */
export async function isStaff(userId: string) {
  const allowed = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
  if (!allowed.length) return false
  const [person] = await db.select({ email: user.email, verified: user.emailVerified }).from(user).where(eq(user.id, userId)).limit(1)
  return Boolean(person?.verified && allowed.includes(person.email.toLowerCase()))
}

/** What a trade account still needs before jobs can be sent to it. */
export async function readiness(userId: string) {
  const [account] = await db.select().from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return null
  const [credentials, [billing]] = await Promise.all([
    db.select().from(tradeCredential).where(eq(tradeCredential.userId, userId)),
    db.select({ card: tradeBilling.paymentMethodId }).from(tradeBilling).where(and(eq(tradeBilling.userId, userId), eq(tradeBilling.livemode, liveMode()))).limit(1),
  ])
  const verified = verifiedTypes(credentials)
  const missing: string[] = []
  if (!account.phone) missing.push('phone')
  if (!account.areas.length) missing.push('areas')
  if (!account.services.length) missing.push('services')
  if (!billing?.card) missing.push('card')
  for (const type of BASE_CREDENTIALS) if (!verified.has(type)) missing.push(type)
  if (account.companyBlocked) missing.push('company')
  return { account, credentials, verified, missing, ready: missing.length === 0 }
}

// ---------- Briefs ----------

const PHONE = /^(?:\+44|0)\d{9,10}$/
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')

export type BriefInput = {
  service: string
  title: string
  job: string
  scope: string
  access: string
  timing: string
  location: string
  address: string
  phone: string
  range: [number, number] | null
  remedial: boolean
}

/** The example job /brief opens with (public/hobwell/brief.js). Never accepted as a real job. */
const EXAMPLE_BRIEF_JOB = 'Our kitchen mixer tap drips continuously, even when both handles are turned off. We’d like someone to check it and repair it, or advise on a replacement if needed.'

export function parseBrief(body: Record<string, unknown>): Result<BriefInput> {
  const service = clean(body.service, 60)
  if (!(SERVICES as readonly string[]).includes(service)) return fail('bad-service')
  const title = clean(body.title, 120)
  if (title.length < 3) return fail('bad-title')
  const job = clean(body.job, 2000)
  if (job.length < 10) return fail('bad-job')
  if (job === clean(EXAMPLE_BRIEF_JOB, 2000)) return fail('example-brief')
  const location = clean(body.location, 120)
  if (!outwardCode(location)) return fail('bad-location')
  const phone = clean(body.phone, 30).replace(/[\s()-]/g, '')
  if (!PHONE.test(phone)) return fail('bad-phone')
  let range: [number, number] | null = null
  if (Array.isArray(body.range) && body.range.length === 2) {
    const [low, high] = body.range.map(Number)
    if (Number.isInteger(low) && Number.isInteger(high) && low > 0 && high >= low && high <= 1_000_000) range = [low, high]
  }
  return {
    ok: true,
    value: { service, title, job, scope: clean(body.scope, 2000), access: clean(body.access, 1000), timing: clean(body.timing, 60), location, address: clean(body.address, 200), phone, range, remedial: body.remedial === true },
  }
}

const newRef = () => 'HB-' + randomBytes(5).toString('base64url').replace(/[-_]/g, '').toUpperCase().slice(0, 6).padEnd(6, '7')

/** Up to three qualified, available trades for a brief, spreading work fairly between them. */
/** Up to three qualified trades for a brief, least busy first (ties at random). */
async function qualifiedTrades(service: string, outward: string, requirements: CredentialType[]) {
  const qualified = await qualifiedTradeIds(service, outward, requirements)
  if (!qualified.length) return []

  const recent = await db
    .select({ userId: briefMatch.tradeUserId, count: sql<number>`count(*)::int` })
    .from(briefMatch)
    .where(and(inArray(briefMatch.tradeUserId, qualified), gte(briefMatch.createdAt, new Date(Date.now() - 14 * DAY))))
    .groupBy(briefMatch.tradeUserId)
  const load = new Map(recent.map(r => [r.userId, r.count]))
  return qualified
    .map(id => ({ id, load: load.get(id) ?? 0, tie: Math.random() }))
    .sort((a, b) => a.load - b.load || a.tie - b.tie)
    .slice(0, MAX_MATCHES)
    .map(t => t.id)
}

/** Every trade that meets a brief's rules: service, area, card, phone, not paused or blocked, every credential. */
async function qualifiedTradeIds(service: string, outward: string, requirements: CredentialType[]) {
  const candidates = await db
    .select({ userId: tradeAccount.userId, pausedUntil: tradeAccount.pausedUntil, phone: tradeAccount.phone })
    .from(tradeAccount)
    .innerJoin(tradeBilling, eq(tradeBilling.userId, tradeAccount.userId))
    .where(
      and(
        arrayContains(tradeAccount.services, [service]),
        arrayContains(tradeAccount.areas, [outward]),
        // Companies House shows the company closed, insolvent or being struck off (lib/company-watch.ts).
        eq(tradeAccount.companyBlocked, false),
        sql`${tradeBilling.paymentMethodId} is not null`,
        eq(tradeBilling.livemode, liveMode()),
      ),
    )
  const available = candidates.filter(c => c.phone && (!c.pausedUntil || c.pausedUntil.getTime() < Date.now()))
  if (!available.length) return []

  const ids = available.map(c => c.userId)
  const credentials = await db.select().from(tradeCredential).where(inArray(tradeCredential.userId, ids))
  const needed = [...BASE_CREDENTIALS, ...requirements]
  return ids.filter(id => {
    const verified = verifiedTypes(credentials.filter(row => row.userId === id))
    return needed.every(type => verified.has(type))
  })
}

/** Whether this trade meets every rule for this brief, the same rules normal matching uses. */
export async function isQualifiedFor(tradeUserId: string, brief: { service: string; outward: string; requirements: string[] }) {
  return (await qualifiedTradeIds(brief.service, brief.outward, brief.requirements as CredentialType[])).includes(tradeUserId)
}

// A brief's matches that still count towards its "up to three professionals".
const LIVE_MATCH = ['sent', 'quoted', 'awaiting_fee', 'chosen']

/**
 * Adds one more qualified trade to a brief the customer asked them onto (lib/slots.ts), as long as it still has
 * room under the three-professional limit. The trade is told the same way as normal matching.
 */
export async function addTradeToBrief(briefId: number, tradeUserId: string, link: (path: string) => string) {
  const [brief] = await db.select().from(jobBrief).where(eq(jobBrief.id, briefId)).limit(1)
  if (!brief || !['open', 'unmatched'].includes(brief.status)) return fail('brief-closed')
  if (!(await isQualifiedFor(tradeUserId, brief))) return fail('not-qualified')
  // Additions to one brief happen one at a time, so several at once can't pass the three-professional limit.
  const outcome = await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`brief-matches:${briefId}`}))`)
    const matches = await tx.select({ tradeUserId: briefMatch.tradeUserId, status: briefMatch.status }).from(briefMatch).where(eq(briefMatch.briefId, briefId))
    if (matches.some(m => m.tradeUserId === tradeUserId)) return 'already' as const
    if (matches.filter(m => LIVE_MATCH.includes(m.status)).length >= MAX_MATCHES) return 'brief-full' as const
    const [added] = await tx.insert(briefMatch).values({ briefId, tradeUserId }).onConflictDoNothing().returning({ id: briefMatch.id })
    return added ? ('added' as const) : ('already' as const)
  })
  if (outcome === 'brief-full') return fail('brief-full')
  if (outcome === 'already') return { ok: true as const, value: 'already' as const }
  if (brief.status === 'unmatched') await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, briefId), eq(jobBrief.status, 'unmatched')))
  const [trade] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, tradeUserId)).limit(1)
  const title = redactContacts(brief.title).text
  if (trade) await sendEmail({ to: trade.email, ...newJobEmail({ name: trade.name }, { title, area: brief.outward }, link) })
  await sendPushTo([tradeUserId], { title: 'New job near you', body: `${title} · ${brief.outward}`, url: '/trade?source=push#jobs', tag: `brief-${briefId}` })
  await whatsappUsers([tradeUserId], 'new_job', [title, brief.outward], { declineBrief: briefId })
  return { ok: true as const, value: 'added' as const }
}

// How long a business the customer asked for by name gets the brief to itself (see createBrief).
const DIRECT_FIRST_REFUSAL_MS = 2 * DAY

/**
 * Saves a customer's brief and sends it to qualified trades nearby. If the customer asked one business by name
 * (its public record's "Ask for a quote"), and that business qualifies by the same rules, it gets the brief alone
 * for two days; expandDirectRequests then sends it to others if it hasn't quoted.
 */
export async function createBrief(userId: string, input: BriefInput, link: (path: string) => string, opts: { requestedTradeId?: string | null; source?: AdSource | null } = {}) {
  const outward = outwardCode(input.location)!
  const requirements = requirementsFor(input.service, [input.title, input.job, input.scope].join(' '))
  const requested = opts.requestedTradeId && opts.requestedTradeId !== userId && (await isQualifiedFor(opts.requestedTradeId, { service: input.service, outward, requirements })) ? opts.requestedTradeId : null
  let brief: typeof jobBrief.$inferSelect | undefined
  for (let attempt = 0; attempt < 4 && !brief; attempt++) {
    ;[brief] = await db
      .insert(jobBrief)
      .values({
        ref: newRef(),
        userId,
        service: input.service,
        title: input.title,
        job: input.job,
        scope: input.scope || null,
        access: input.access || null,
        timing: input.timing || null,
        location: input.location,
        outward,
        address: input.address || null,
        phone: input.phone,
        rangeLow: input.range?.[0] ?? null,
        rangeHigh: input.range?.[1] ?? null,
        requirements,
        remedial: input.remedial,
        source: opts.source ?? null,
        requestedTradeId: requested,
        exclusiveUntil: requested ? new Date(Date.now() + DIRECT_FIRST_REFUSAL_MS) : null,
      })
      .onConflictDoNothing()
      .returning()
  }
  if (!brief) throw new Error('Could not create a brief reference')

  const trades = requested ? [requested] : await qualifiedTrades(input.service, outward, requirements)
  if (trades.length) {
    await db.insert(briefMatch).values(trades.map(tradeUserId => ({ briefId: brief!.id, tradeUserId }))).onConflictDoNothing()
    const people = await db.select({ id: user.id, email: user.email, name: user.name }).from(user).where(inArray(user.id, trades))
    const title = redactContacts(input.title).text
    await Promise.all([
      ...people.map(p => sendEmail({ to: p.email, ...newJobEmail({ name: p.name }, { title, area: outward }, link) })),
      // Same details as the email: the job and the postcode district, nothing about the customer.
      sendPushTo(trades, { title: 'New job near you', body: `${title} · ${outward}`, url: '/trade?source=push#jobs', tag: `brief-${brief.id}` }),
      whatsappUsers(trades, 'new_job', [title, outward], { declineBrief: brief.id }),
    ])
  } else {
    await db.update(jobBrief).set({ status: 'unmatched', updatedAt: new Date() }).where(eq(jobBrief.id, brief.id))
  }
  return { ref: brief.ref, id: brief.id, matched: trades.length, requirements, direct: opts.requestedTradeId ? (requested ? ('sent' as const) : ('not-qualified' as const)) : null }
}

/**
 * Daily: briefs whose chosen business had first refusal and either declined or let the two days pass without
 * quoting go to up to two more checked businesses, and the customer is told. If the chosen business quoted, the
 * customer has what they asked for, and nothing else is sent. Each brief is claimed first, so two runs can't
 * send it twice.
 */
export async function expandDirectRequests(link: (path: string) => string) {
  const due = await db
    .select()
    .from(jobBrief)
    .where(and(eq(jobBrief.status, 'open'), isNotNull(jobBrief.exclusiveUntil), lte(jobBrief.exclusiveUntil, new Date())))
    .limit(50)
  let expanded = 0
  for (const brief of due) {
    const [claimed] = await db
      .update(jobBrief)
      .set({ exclusiveUntil: null, updatedAt: new Date() })
      .where(and(eq(jobBrief.id, brief.id), isNotNull(jobBrief.exclusiveUntil)))
      .returning({ id: jobBrief.id })
    if (!claimed) continue
    const matches = await db.select({ tradeUserId: briefMatch.tradeUserId, status: briefMatch.status }).from(briefMatch).where(eq(briefMatch.briefId, brief.id))
    const chosen = matches.find(m => m.tradeUserId === brief.requestedTradeId)
    if (chosen && ['quoted', 'awaiting_fee', 'chosen'].includes(chosen.status)) continue
    const already = new Set(matches.map(m => m.tradeUserId))
    const room = MAX_MATCHES - matches.filter(m => LIVE_MATCH.includes(m.status)).length
    const more = (await qualifiedTradeIds(brief.service, brief.outward, brief.requirements as CredentialType[])).filter(id => !already.has(id)).slice(0, Math.max(0, room))
    if (!more.length) continue
    await db.insert(briefMatch).values(more.map(tradeUserId => ({ briefId: brief.id, tradeUserId }))).onConflictDoNothing()
    const people = await db.select({ id: user.id, email: user.email, name: user.name }).from(user).where(inArray(user.id, [...more, brief.userId]))
    const title = redactContacts(brief.title).text
    await Promise.all(
      people.map(p =>
        sendEmail({ to: p.email, ...(p.id === brief.userId ? matchedLaterEmail({ name: p.name }, { title: brief.title, count: more.length }, link) : newJobEmail({ name: p.name }, { title, area: brief.outward }, link)) }),
      ),
    )
    await sendPushTo(more, { title: 'New job near you', body: `${title} · ${brief.outward}`, url: '/trade?source=push#jobs', tag: `brief-${brief.id}` })
    await whatsappUsers(more, 'new_job', [title, brief.outward], { declineBrief: brief.id })
    expanded++
  }
  return expanded
}

/**
 * Tries again for recent briefs nobody could take, for example after a tradesperson's credentials are verified.
 * Each brief is claimed before routing, so two runs can't send it twice.
 */
export async function retryUnmatched(link: (path: string) => string) {
  const waiting = await db
    .select()
    .from(jobBrief)
    .where(and(eq(jobBrief.status, 'unmatched'), gte(jobBrief.createdAt, new Date(Date.now() - 14 * DAY))))
    .limit(50)
  let matched = 0
  for (const brief of waiting) {
    const trades = await qualifiedTrades(brief.service, brief.outward, brief.requirements as CredentialType[])
    if (!trades.length) continue
    const [claimed] = await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, brief.id), eq(jobBrief.status, 'unmatched'))).returning()
    if (!claimed) continue
    await db.insert(briefMatch).values(trades.map(tradeUserId => ({ briefId: brief.id, tradeUserId }))).onConflictDoNothing()
    const people = await db.select({ id: user.id, email: user.email, name: user.name }).from(user).where(inArray(user.id, [...trades, brief.userId]))
    await Promise.all(
      people.map(p =>
        sendEmail({
          to: p.email,
          ...(p.id === brief.userId ? matchedLaterEmail({ name: p.name }, { title: brief.title, count: trades.length }, link) : newJobEmail({ name: p.name }, { title: redactContacts(brief.title).text, area: brief.outward }, link)),
        }),
      ),
    )
    await sendPushTo(trades, { title: 'New job near you', body: `${redactContacts(brief.title).text} · ${brief.outward}`, url: '/trade?source=push#jobs', tag: `brief-${brief.id}` })
    await whatsappUsers(trades, 'new_job', [redactContacts(brief.title).text, brief.outward], { declineBrief: brief.id })
    matched++
  }
  return matched
}

/** The area a trade sees before being chosen: the postcode district and town, never the full postcode or address. */
function publicArea(brief: typeof jobBrief.$inferSelect) {
  const town = brief.location.replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/gi, '').replace(/^[\s·,.-]+|[\s·,.-]+$/g, '')
  return town && town.toUpperCase() !== brief.outward ? `${brief.outward} · ${redactContacts(town).text}` : brief.outward
}

// ---------- The trade's side ----------

/** The dashboard shows the latest 50; the data export passes `all` to get every one. */
export async function tradeJobs(tradeUserId: string, { all = false }: { all?: boolean } = {}) {
  const rows = await db
    .select({ match: briefMatch, brief: jobBrief, customer: { name: user.name, email: user.email } })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(user, eq(user.id, jobBrief.userId))
    .where(eq(briefMatch.tradeUserId, tradeUserId))
    .orderBy(desc(briefMatch.createdAt))
    .limit(all ? 100_000 : 50)
  const [fees, media] = await Promise.all([
    rows.length ? db.select().from(matchFee).where(and(eq(matchFee.userId, tradeUserId), inArray(matchFee.matchRef, rows.map(r => `match:${r.match.id}`)))) : [],
    mediaFor(rows.map(r => r.brief.id)).catch((): Awaited<ReturnType<typeof mediaFor>> => new Map()),
  ])
  return rows.map(({ match, brief, customer }) => {
    const chosen = match.status === 'chosen'
    const fee = fees.find(f => f.matchRef === `match:${match.id}`)
    const chosenAt = match.chosenAt?.getTime() ?? 0
    return {
      id: match.id,
      status: match.status,
      briefStatus: brief.status,
      ref: brief.ref,
      service: brief.service,
      title: redactContacts(brief.title).text,
      job: redactContacts(brief.job).text,
      scope: brief.scope ? redactContacts(brief.scope).text : null,
      access: brief.access ? redactContacts(brief.access).text : null,
      timing: brief.timing,
      remedial: brief.remedial,
      media: (media.get(brief.id) ?? []).map(({ url, type }) => ({ url, type })),
      area: publicArea(brief),
      range: brief.rangeLow && brief.rangeHigh ? [brief.rangeLow, brief.rangeHigh] : null,
      requirements: brief.requirements.map(type => CREDENTIALS[type as CredentialType]?.short ?? type),
      quote: match.quotePence ? { pence: match.quotePence, message: match.quoteMessage, availability: match.quoteAvailability, flagged: match.quoteFlagged } : null,
      fee: fee ? { id: fee.id, status: fee.status, amountPence: fee.amountPence } : null,
      customer: chosen ? { name: customer.name, email: customer.email, phone: brief.phone, address: brief.address, location: brief.location } : null,
      chosenAt: match.chosenAt?.toISOString() ?? null,
      inTouch: Boolean(match.customerInTouchAt),
      outcome: match.outcome,
      // The customer's steps for this job, read-only here: only the customer can mark them.
      milestones: chosen
        ? {
            inTouchAt: match.customerInTouchAt?.toISOString() ?? null,
            startOn: match.startOn,
            startedAt: match.workStartedAt?.toISOString() ?? null,
            finishedAt: match.finishedAt?.toISOString() ?? null,
            priceAsAgreed: match.priceAsAgreed,
            workAsAgreed: match.workAsAgreed,
          }
        : null,
      canReportNoReply:
        chosen && !match.customerInTouchAt && !match.noReplyReportedAt && fee?.status === 'succeeded' && Date.now() - chosenAt >= NO_REPLY_AFTER_DAYS * DAY && Date.now() - chosenAt <= NO_REPLY_UNTIL_DAYS * DAY,
      noReplyFrom: chosen ? new Date(chosenAt + NO_REPLY_AFTER_DAYS * DAY).toISOString() : null,
    }
  })
}

/** Customers whose job with this trade went ahead. They're the trade's to rebook directly, with no fee. */
export async function tradeCustomers(tradeUserId: string) {
  const rows = await db
    .select({ customerId: jobBrief.userId, name: user.name, email: user.email, phone: jobBrief.phone, title: jobBrief.title, at: briefMatch.outcomeAt })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(user, eq(user.id, jobBrief.userId))
    .where(and(eq(briefMatch.tradeUserId, tradeUserId), eq(briefMatch.status, 'chosen'), eq(briefMatch.outcome, 'went_ahead')))
    .orderBy(desc(briefMatch.outcomeAt))
    .limit(1000)
  const byCustomer = new Map<string, { name: string; email: string; phone: string; lastJob: string; lastJobOn: string | null; jobs: number }>()
  for (const row of rows) {
    const existing = byCustomer.get(row.customerId)
    if (existing) existing.jobs++
    else byCustomer.set(row.customerId, { name: row.name, email: row.email, phone: row.phone, lastJob: row.title, lastJobOn: row.at?.toISOString().slice(0, 10) ?? null, jobs: 1 })
  }
  return [...byCustomer.values()]
}

export function parseQuote(body: Record<string, unknown>) {
  const pounds = Number(body.price)
  if (!Number.isFinite(pounds) || pounds < 1 || pounds > 100_000) return fail('bad-price')
  const message = clean(body.message, 1000)
  if (message.length < 10) return fail('bad-message')
  const availability = clean(body.availability, 120)
  return { ok: true as const, value: { pence: Math.round(pounds * 100), message, availability } }
}

/** Saves or updates a trade's quote. Contact details are removed before the customer can see it. */
export async function sendQuote(tradeUserId: string, matchId: number, quote: { pence: number; message: string; availability: string }, link?: (path: string) => string) {
  const message = redactContacts(quote.message)
  const availability = redactContacts(quote.availability)
  const [before] = await db.select({ status: briefMatch.status }).from(briefMatch).where(and(eq(briefMatch.id, matchId), eq(briefMatch.tradeUserId, tradeUserId))).limit(1)
  const [updated] = await db
    .update(briefMatch)
    .set({
      status: 'quoted',
      quotePence: quote.pence,
      quoteMessage: message.text,
      quoteAvailability: availability.text || null,
      quoteFlagged: message.removed || availability.removed,
      quotedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(briefMatch.id, matchId),
        eq(briefMatch.tradeUserId, tradeUserId),
        inArray(briefMatch.status, ['sent', 'quoted']),
        sql`exists (select 1 from ${jobBrief} where ${jobBrief.id} = ${briefMatch.briefId} and ${jobBrief.status} = 'open')`,
      ),
    )
    .returning()
  if (!updated) return fail('not-open')
  if (before?.status === 'sent' && link) {
    const [row] = await db
      .select({ customerId: jobBrief.userId, title: jobBrief.title, email: user.email, name: user.name, businessName: tradeAccount.businessName })
      .from(jobBrief)
      .innerJoin(user, eq(user.id, jobBrief.userId))
      .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeUserId))
      .where(eq(jobBrief.id, updated.briefId))
      .limit(1)
    if (row) {
      await sendEmail({ to: row.email, ...quoteReceivedEmail({ name: row.name }, { title: row.title, pence: quote.pence }, link) })
      const price = `£${(quote.pence / 100).toLocaleString('en-GB', { minimumFractionDigits: quote.pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
      await whatsappUsers([row.customerId], 'quote_received', [redactContacts(row.title).text, price])
    }
  }
  return { ok: true as const, value: { removed: message.removed || availability.removed } }
}

export async function declineMatch(tradeUserId: string, matchId: number) {
  const [updated] = await db
    .update(briefMatch)
    .set({ status: 'declined', updatedAt: new Date() })
    .where(
      and(
        eq(briefMatch.id, matchId),
        eq(briefMatch.tradeUserId, tradeUserId),
        inArray(briefMatch.status, ['sent', 'quoted']),
        // Not while the customer is choosing: their choice may be charging this trade's fee right now.
        sql`not exists (select 1 from ${jobBrief} where ${jobBrief.id} = ${briefMatch.briefId} and ${jobBrief.status} in ('choosing', 'awaiting_fee'))`,
      ),
    )
    .returning()
  if (!updated) return fail('not-open')
  // The business the customer asked for said no: end its first refusal, so the brief goes to others next run.
  await db.update(jobBrief).set({ exclusiveUntil: new Date() }).where(and(eq(jobBrief.id, updated.briefId), eq(jobBrief.requestedTradeId, tradeUserId), isNotNull(jobBrief.exclusiveUntil)))
  return { ok: true as const, value: true }
}

/** Refunds the match fee when the customer never got in touch: only after 7 days, and only if they haven't said they're in touch. */
export async function reportNoReply(tradeUserId: string, matchId: number) {
  const [claimed] = await db
    .update(briefMatch)
    .set({ noReplyReportedAt: new Date(), outcome: 'no_reply', outcomeAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(briefMatch.id, matchId),
        eq(briefMatch.tradeUserId, tradeUserId),
        eq(briefMatch.status, 'chosen'),
        isNull(briefMatch.customerInTouchAt),
        isNull(briefMatch.noReplyReportedAt),
        lte(briefMatch.chosenAt, new Date(Date.now() - NO_REPLY_AFTER_DAYS * DAY)),
        gte(briefMatch.chosenAt, new Date(Date.now() - NO_REPLY_UNTIL_DAYS * DAY)),
      ),
    )
    .returning()
  if (!claimed) return fail('not-eligible')
  // If there's nothing to refund, or the refund fails, the report is undone so the job's outcome isn't recorded wrongly.
  const undo = () => db.update(briefMatch).set({ noReplyReportedAt: null, outcome: null, outcomeAt: null }).where(eq(briefMatch.id, matchId))
  const [fee] = await db.select().from(matchFee).where(and(eq(matchFee.matchRef, `match:${matchId}`), eq(matchFee.userId, tradeUserId))).limit(1)
  if (!fee) {
    await undo()
    return fail('no-fee')
  }
  const refund = await refundMatchFee(tradeUserId, fee.id)
  if (!refund.ok) {
    await undo()
    return fail(refund.reason)
  }
  return { ok: true as const, value: true }
}

// ---------- The customer's side ----------

// A customer sees who a professional is once they've chosen them (including while the fee is being confirmed).
const revealed = (status: string) => status === 'chosen' || status === 'awaiting_fee'

// A stable, unguessable order and label per brief: the same on every page load, but not by price or sign-up date.
const blindKey = (briefId: number, matchId: number) => createHash('sha256').update(`${process.env.BETTER_AUTH_SECRET ?? ''}:blind:${briefId}:${matchId}`).digest('hex')

/** The quote text without the business's name or contact details, so customers judge the offer, not the brand. */
function blindMessage(message: string | null, businessName: string) {
  if (!message) return message
  let text = redactContacts(message).text
  const name = businessName.trim()
  if (name.length >= 3) {
    // Only the distinctive parts of a name are masked, so ordinary words like "plumbing" in the quote stay readable.
    const words = name
      .replace(/\b(ltd|limited|llp|plc|and|&|the|co|uk)\b\.?/gi, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !COMMON_NAME_WORDS.has(w.toLowerCase()))
    for (const part of [name, ...words]) text = text.replace(new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), '[name hidden]')
    text = text.replace(/\[name hidden\](?:\s+(?:\[name hidden\]|ltd|limited|plumbing|electrical|services))+/gi, '[name hidden]')
  }
  return text
}
const COMMON_NAME_WORDS = new Set([
  'plumbing', 'plumbers', 'heating', 'electrical', 'electrics', 'electricians', 'building', 'builders', 'services', 'solutions', 'roofing',
  'joinery', 'carpentry', 'decorating', 'decorators', 'gardens', 'gardening', 'landscaping', 'property', 'maintenance', 'repairs',
  'home', 'homes', 'group', 'local', 'construction', 'contractors', 'interiors', 'kitchens', 'bathrooms', 'windows', 'doors', 'gas',
])

/** Jobs a trade was chosen for in the last 12 months, and how many customers said went ahead. */
export async function trackRecordsFor(tradeIds: string[]) {
  if (!tradeIds.length) return new Map<string, { jobs: number; wentAhead: number }>()
  const rows = await db
    .select({
      userId: briefMatch.tradeUserId,
      jobs: sql<number>`count(*) filter (where ${briefMatch.outcome} is not null)::int`,
      wentAhead: sql<number>`count(*) filter (where ${briefMatch.outcome} = 'went_ahead')::int`,
    })
    .from(briefMatch)
    .where(and(inArray(briefMatch.tradeUserId, tradeIds), eq(briefMatch.status, 'chosen'), gte(briefMatch.chosenAt, new Date(Date.now() - 365 * DAY))))
    .groupBy(briefMatch.tradeUserId)
  return new Map(rows.map(r => [r.userId, { jobs: r.jobs, wentAhead: r.wentAhead }]))
}

const COMPANY_KIND: Record<string, string> = { ltd: 'Limited company', 'private-limited-guarant-nsc': 'Limited company', 'private-limited-guarant-nsc-limited-exemption': 'Limited company', llp: 'Limited liability partnership', plc: 'Public limited company' }

/** "Limited company · trading 8 years · in good standing", read from the official record, with no name or number. */
async function companySummary(number: string) {
  try {
    const result = await buildReport(number)
    if (!result.ok) return null
    const { profile, band } = result.report
    const since = profile.date_of_creation ? new Date(profile.date_of_creation) : null
    const years = since ? Math.max(0, Math.floor((Date.now() - since.getTime()) / (365.25 * DAY))) : null
    return { kind: COMPANY_KIND[profile.type ?? ''] ?? 'Registered company', years, standing: BAND[band].label }
  } catch {
    return null
  }
}

/** The customer's page shows the latest 20 briefs; the data export passes `all` to get every one. */
export async function customerBriefs(userId: string, { all = false }: { all?: boolean } = {}) {
  const briefs = await db.select().from(jobBrief).where(eq(jobBrief.userId, userId)).orderBy(desc(jobBrief.createdAt)).limit(all ? 100_000 : 20)
  if (!briefs.length) return []
  const matches = await db
    .select({ match: briefMatch, trade: tradeAccount, email: user.email })
    .from(briefMatch)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .innerJoin(user, eq(user.id, briefMatch.tradeUserId))
    .where(inArray(briefMatch.briefId, briefs.map(b => b.id)))
  const tradeIds = [...new Set(matches.map(m => m.match.tradeUserId))]
  const credentials = tradeIds.length ? await db.select().from(tradeCredential).where(inArray(tradeCredential.userId, tradeIds)) : []
  const trackRecords = await trackRecordsFor(tradeIds)
  // Anonymous company summaries for quotes the customer hasn't chosen yet. Cached Companies House reads.
  const hiddenNumbers = [...new Set(matches.filter(m => !revealed(m.match.status) && m.trade.companyNumber).map(m => m.trade.companyNumber!))]
  const summaries = new Map(await Promise.all(hiddenNumbers.map(async n => [n, await companySummary(n)] as const)))

  return briefs.map(brief => {
    const mine = matches
      .filter(m => m.match.briefId === brief.id)
      // Chosen first, then a stable random order per brief, so neither price nor sign-up date nudges the choice.
      .sort((a, b) => Number(revealed(b.match.status)) - Number(revealed(a.match.status)) || blindKey(brief.id, a.match.id).localeCompare(blindKey(brief.id, b.match.id)))
    const labels = new Map(
      [...mine].sort((a, b) => blindKey(brief.id, a.match.id).localeCompare(blindKey(brief.id, b.match.id))).map((m, i) => [m.match.id, `Professional ${String.fromCharCode(65 + i)}`]),
    )
    return {
      id: brief.id,
      ref: brief.ref,
      service: brief.service,
      title: brief.title,
      location: brief.location,
      status: brief.status,
      createdAt: brief.createdAt.toISOString(),
      sentTo: mine.length,
      waiting: mine.filter(m => m.match.status === 'sent').length,
      followUpDue: mine.some(m => m.match.status === 'chosen' && !m.match.outcome && m.match.chosenAt && Date.now() - m.match.chosenAt.getTime() >= FOLLOW_UP_AFTER_DAYS * DAY),
      quotes: mine
        .filter(m => ['quoted', 'chosen', 'awaiting_fee', 'unavailable', 'lost'].includes(m.match.status) && m.match.quotePence)
        .map(({ match, trade, email }) => {
          const chosen = match.status === 'chosen'
          // Before the customer chooses, nothing that identifies the business leaves the server.
          const named = revealed(match.status)
          return {
            id: match.id,
            status: match.status,
            label: labels.get(match.id)!,
            businessName: named ? trade.businessName : null,
            trade: trade.trade,
            companyNumber: named ? trade.companyNumber : null,
            company: named ? null : trade.companyNumber ? (summaries.get(trade.companyNumber) ?? null) : { kind: 'Sole trader or partnership', years: null, standing: null },
            track: trackRecords.get(match.tradeUserId) ?? { jobs: 0, wentAhead: 0 },
            pence: match.quotePence!,
            message: named ? match.quoteMessage : blindMessage(match.quoteMessage, trade.businessName),
            // Free text too, so it's blinded the same way: a business can't name itself here before it's chosen.
            availability: named ? match.quoteAvailability : blindMessage(match.quoteAvailability, trade.businessName),
            quotedAt: match.quotedAt?.toISOString() ?? null,
            credentials: credentials
              .filter(c => c.userId === match.tradeUserId && credentialState(c) === 'verified')
              .map(c => ({
                label: CREDENTIALS[c.type as CredentialType]?.short ?? c.type,
                scheme: c.scheme,
                // Registration numbers identify the business, so they only appear once chosen.
                reference: named && c.type !== 'identity' && c.type !== 'insurance' ? c.reference : null,
                checkedOn: c.checkedAt?.toISOString().slice(0, 10) ?? null,
              })),
            contact: chosen ? { phone: trade.phone, email } : null,
            // Registrations the quote claims in its own words that Hobwell hasn't verified, from the original text.
            unchecked: uncheckedClaims(
              `${match.quoteMessage ?? ''}\n${match.quoteAvailability ?? ''}`,
              verifiedTypes(credentials.filter(c => c.userId === match.tradeUserId)),
            ),
            inTouch: Boolean(match.customerInTouchAt),
            outcome: match.outcome,
            milestones: chosen
              ? {
                  inTouchAt: match.customerInTouchAt?.toISOString() ?? null,
                  startOn: match.startOn,
                  startedAt: match.workStartedAt?.toISOString() ?? null,
                  finishedAt: match.finishedAt?.toISOString() ?? null,
                  priceAsAgreed: match.priceAsAgreed,
                  workAsAgreed: match.workAsAgreed,
                }
              : null,
          }
        }),
    }
  })
}

async function finalizeMatch(matchId: number, link: (path: string) => string) {
  const [match] = await db
    .update(briefMatch)
    .set({ status: 'chosen', chosenAt: new Date(), updatedAt: new Date() })
    .where(and(eq(briefMatch.id, matchId), inArray(briefMatch.status, ['quoted', 'awaiting_fee'])))
    .returning()
  if (!match) return false
  await db.update(briefMatch).set({ status: 'lost', updatedAt: new Date() }).where(and(eq(briefMatch.briefId, match.briefId), ne(briefMatch.id, match.id), inArray(briefMatch.status, ['sent', 'quoted'])))
  const [brief] = await db.update(jobBrief).set({ status: 'matched', updatedAt: new Date() }).where(eq(jobBrief.id, match.briefId)).returning()

  const [[customer], [tradePerson], [trade], creds] = await Promise.all([
    db.select().from(user).where(eq(user.id, brief.userId)).limit(1),
    db.select().from(user).where(eq(user.id, match.tradeUserId)).limit(1),
    db.select().from(tradeAccount).where(eq(tradeAccount.userId, match.tradeUserId)).limit(1),
    db.select().from(tradeCredential).where(eq(tradeCredential.userId, match.tradeUserId)),
  ])
  const checks = creds.filter(c => credentialState(c) === 'verified').map(c => CREDENTIALS[c.type as CredentialType]?.short ?? c.type)
  await Promise.all([
    sendEmail({
      to: customer.email,
      ...chosenCustomerEmail(
        { name: customer.name },
        { title: brief.title, businessName: trade.businessName, phone: trade.phone ?? '', email: tradePerson.email, pence: match.quotePence, when: match.quoteAvailability, checks },
        link,
      ),
    }),
    sendEmail({
      to: tradePerson.email,
      ...chosenTradeEmail({ name: tradePerson.name }, { title: brief.title, customerName: customer.name, phone: brief.phone, email: customer.email, address: brief.address ?? brief.location }, link),
    }),
  ])
  return true
}

/**
 * The customer chooses a quote. The trade's match fee is charged first; contact details are only shared once it's paid.
 * Choosing again after an unclear result is safe: the fee for a match can only ever be charged once.
 */
export async function chooseQuote(customerId: string, matchId: number, link: (path: string) => string): Promise<Result<{ state: 'chosen' | 'awaiting_fee' }>> {
  const [row] = await db
    .select({ match: briefMatch, brief: jobBrief })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(and(eq(briefMatch.id, matchId), eq(jobBrief.userId, customerId)))
    .limit(1)
  if (!row) return fail('not-found')
  if (row.match.status !== 'quoted' || !row.match.quotePence) return fail('not-available')

  // Only one choice at a time per brief.
  const [locked] = await db
    .update(jobBrief)
    .set({ status: 'choosing', updatedAt: new Date() })
    .where(and(eq(jobBrief.id, row.brief.id), eq(jobBrief.status, 'open')))
    .returning()
  if (!locked) return fail('already-choosing')

  const charge = await chargeMatchFee({ matchRef: `match:${matchId}`, userId: row.match.tradeUserId, band: bandForJobTotal(row.match.quotePence / 100) })
  const status = charge.ok ? charge.value.status : charge.reason

  // If the match changed while the fee was charged, refund it and let the customer choose again.
  const reopen = async () => {
    await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, row.brief.id), eq(jobBrief.status, 'choosing')))
    return fail('trade-unavailable')
  }

  if (status === 'succeeded') {
    if (await finalizeMatch(matchId, link)) return { ok: true, value: { state: 'chosen' } }
    if (charge.ok) await refundMatchFee(row.match.tradeUserId, charge.value.id)
    return reopen()
  }
  if (status === 'needs_authentication' || status === 'processing') {
    // A fee approved or settled later for a match that's no longer waiting is refunded by onFeeApproved.
    const [waiting] = await db
      .update(briefMatch)
      .set({ status: 'awaiting_fee', updatedAt: new Date() })
      .where(and(eq(briefMatch.id, matchId), eq(briefMatch.status, 'quoted')))
      .returning()
    if (!waiting) return reopen()
    await db.update(jobBrief).set({ status: 'awaiting_fee', updatedAt: new Date() }).where(eq(jobBrief.id, row.brief.id))
    const [tradePerson] = await db.select().from(user).where(eq(user.id, row.match.tradeUserId)).limit(1)
    if (tradePerson) await sendEmail({ to: tradePerson.email, ...feeApprovalEmail({ name: tradePerson.name }, { title: row.brief.title }, link) })
    return { ok: true, value: { state: 'awaiting_fee' } }
  }
  if (status === 'uncertain' || status === 'charging') {
    // If Stripe did take the payment, its webhook settles the fee and refunds it unless this match is chosen by then.
    await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, row.brief.id), eq(jobBrief.status, 'choosing')))
    return fail('try-again')
  }
  // Anything other than the trade's own card failing (payments not set up, a fee already being refunded…) is on
  // Hobwell's side or temporary: the customer can try again, and the trade stays on the brief.
  if (status !== 'failed' && status !== 'no-card') {
    await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, row.brief.id), eq(jobBrief.status, 'choosing')))
    return fail('try-again')
  }
  // Declined card or no card: this trade can't take it, so the customer can choose someone else.
  await db.update(briefMatch).set({ status: 'unavailable', updatedAt: new Date() }).where(eq(briefMatch.id, matchId))
  await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(eq(jobBrief.id, row.brief.id))
  return fail('trade-unavailable')
}

/** A trade approved a fee their bank wanted to check. Completes the match, or refunds if the customer has since moved on. */
export async function onFeeApproved(tradeUserId: string, fee: typeof matchFee.$inferSelect, link: (path: string) => string) {
  if (!fee.matchRef.startsWith('match:') || fee.status !== 'succeeded') return
  const matchId = Number(fee.matchRef.slice('match:'.length))
  const [match] = await db.select().from(briefMatch).where(and(eq(briefMatch.id, matchId), eq(briefMatch.tradeUserId, tradeUserId))).limit(1)
  if (match?.status === 'awaiting_fee' && (await finalizeMatch(matchId, link))) return
  if (match?.status !== 'chosen') await refundMatchFee(tradeUserId, fee.id)
}

/** True while the customer's "choose this quote" request is still finishing for this fee's match. */
export async function matchBeingChosen(fee: typeof matchFee.$inferSelect) {
  if (!fee.matchRef.startsWith('match:')) return false
  const matchId = Number(fee.matchRef.slice('match:'.length))
  const [row] = await db
    .select({ match: briefMatch.status, brief: jobBrief.status })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(eq(briefMatch.id, matchId))
    .limit(1)
  return row?.match === 'quoted' && row.brief === 'choosing'
}

/** A delayed match fee payment failed: the trade can't be matched, so the customer's other quotes open up again. */
export async function onFeeFailed(tradeUserId: string, fee: typeof matchFee.$inferSelect) {
  if (!fee.matchRef.startsWith('match:') || fee.status !== 'failed') return
  const matchId = Number(fee.matchRef.slice('match:'.length))
  const [match] = await db
    .update(briefMatch)
    .set({ status: 'unavailable', updatedAt: new Date() })
    .where(and(eq(briefMatch.id, matchId), eq(briefMatch.tradeUserId, tradeUserId), eq(briefMatch.status, 'awaiting_fee')))
    .returning()
  if (match) await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, match.briefId), eq(jobBrief.status, 'awaiting_fee')))
}

/** The customer gives up waiting for a trade to approve their fee and goes back to the other quotes. */
export async function cancelAwaiting(customerId: string, matchId: number) {
  const [row] = await db
    .select({ match: briefMatch, brief: jobBrief })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(and(eq(briefMatch.id, matchId), eq(jobBrief.userId, customerId), eq(briefMatch.status, 'awaiting_fee')))
    .limit(1)
  if (!row) return fail('not-found')
  // Only if it's still waiting: the trade may have approved the fee a moment ago and completed the match.
  const [cancelled] = await db
    .update(briefMatch)
    .set({ status: 'unavailable', updatedAt: new Date() })
    .where(and(eq(briefMatch.id, matchId), eq(briefMatch.status, 'awaiting_fee')))
    .returning()
  if (!cancelled) return fail('not-found')
  await db.update(jobBrief).set({ status: 'open', updatedAt: new Date() }).where(and(eq(jobBrief.id, row.brief.id), eq(jobBrief.status, 'awaiting_fee')))
  return { ok: true as const, value: true }
}

const OUTCOMES = ['in_touch', 'went_ahead', 'didnt_go_ahead'] as const
export const isOutcome = (value: unknown): value is (typeof OUTCOMES)[number] => typeof value === 'string' && (OUTCOMES as readonly string[]).includes(value)

/** The customer tells us how it went. Saying they're in touch also stops a no-reply refund. */
export async function recordOutcome(customerId: string, matchId: number, outcome: (typeof OUTCOMES)[number]) {
  const owned = sql`exists (select 1 from ${jobBrief} where ${jobBrief.id} = ${briefMatch.briefId} and ${jobBrief.userId} = ${customerId})`
  const set =
    outcome === 'in_touch'
      ? { customerInTouchAt: sql`coalesce(${briefMatch.customerInTouchAt}, now())`, updatedAt: new Date() }
      : { outcome, outcomeAt: new Date(), customerInTouchAt: sql`coalesce(${briefMatch.customerInTouchAt}, now())`, updatedAt: new Date() }
  const [updated] = await db.update(briefMatch).set(set).where(and(eq(briefMatch.id, matchId), eq(briefMatch.status, 'chosen'), owned)).returning()
  return updated ? { ok: true as const, value: true } : fail('not-found')
}

const MILESTONES = ['date_agreed', 'started', 'finished'] as const
export const isMilestone = (value: unknown): value is (typeof MILESTONES)[number] => typeof value === 'string' && (MILESTONES as readonly string[]).includes(value)
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar day from a month ago to a year ahead, for the agreed start date. */
function startDay(value: unknown) {
  if (typeof value !== 'string' || !ISO_DAY.test(value)) return null
  const ms = Date.parse(`${value}T12:00:00Z`)
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value) return null
  return ms >= Date.now() - 31 * DAY && ms <= Date.now() + 366 * DAY ? value : null
}

/**
 * One step of a chosen job, tapped by the customer: the start date agreed, work started, or finished with two yes/no
 * answers (price as agreed, work as agreed). Steps can be skipped but not undone. Each step implies the ones before:
 * finishing also records "went ahead", so the trade's track record counts it the same way as before.
 */
export async function recordMilestone(customerId: string, matchId: number, step: (typeof MILESTONES)[number], input: Record<string, unknown>) {
  const owned = sql`exists (select 1 from ${jobBrief} where ${jobBrief.id} = ${briefMatch.briefId} and ${jobBrief.userId} = ${customerId})`
  const inTouch = { customerInTouchAt: sql`coalesce(${briefMatch.customerInTouchAt}, now())` }
  let set: Record<string, unknown>
  let guard = sql`true`
  if (step === 'date_agreed') {
    const day = startDay(input.startOn)
    if (!day) return fail('bad-date')
    // A changed day gets its own reminder on the new morning.
    set = {
      ...inTouch,
      startOn: day,
      startReminderSentAt: sql`case when ${briefMatch.startOn} = ${day} then ${briefMatch.startReminderSentAt} else null end`,
      tradeReminderSentAt: sql`case when ${briefMatch.startOn} = ${day} then ${briefMatch.tradeReminderSentAt} else null end`,
    }
    guard = sql`${briefMatch.workStartedAt} is null and ${briefMatch.outcome} is null`
  } else if (step === 'started') {
    set = { ...inTouch, workStartedAt: sql`coalesce(${briefMatch.workStartedAt}, now())` }
    guard = sql`${briefMatch.outcome} is null`
  } else {
    if (typeof input.priceAsAgreed !== 'boolean' || typeof input.workAsAgreed !== 'boolean') return fail('bad-answer')
    set = {
      ...inTouch,
      workStartedAt: sql`coalesce(${briefMatch.workStartedAt}, now())`,
      finishedAt: new Date(),
      priceAsAgreed: input.priceAsAgreed,
      workAsAgreed: input.workAsAgreed,
      outcome: 'went_ahead',
      outcomeAt: new Date(),
    }
    guard = sql`${briefMatch.finishedAt} is null and (${briefMatch.outcome} is null or ${briefMatch.outcome} = 'went_ahead')`
  }
  const [updated] = await db
    .update(briefMatch)
    .set({ ...set, updatedAt: new Date() })
    .where(and(eq(briefMatch.id, matchId), eq(briefMatch.status, 'chosen'), owned, guard))
    .returning({ id: briefMatch.id })
  return updated ? { ok: true as const, value: true } : fail('not-found')
}

/**
 * Daily: on the morning work is due to start, the customer gets the agreed terms again and a one-tap link to mark
 * it started. Once per start day: a row is claimed before sending, and changing the day clears the claim.
 */
export async function sendStartDayReminders(link: (path: string) => string) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
  const due = await db
    .select({ match: briefMatch, brief: jobBrief, customer: { name: user.name, email: user.email }, businessName: tradeAccount.businessName })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(user, eq(user.id, jobBrief.userId))
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .where(and(eq(briefMatch.status, 'chosen'), eq(briefMatch.startOn, today), isNull(briefMatch.workStartedAt), isNull(briefMatch.outcome), isNull(briefMatch.startReminderSentAt)))
    .limit(200)
  let sent = 0
  for (const row of due) {
    const [claimed] = await db
      .update(briefMatch)
      .set({ startReminderSentAt: new Date() })
      .where(and(eq(briefMatch.id, row.match.id), eq(briefMatch.startOn, today), isNull(briefMatch.startReminderSentAt)))
      .returning({ id: briefMatch.id })
    if (!claimed) continue
    const email = startDayEmail({ name: row.customer.name }, { title: row.brief.title, businessName: row.businessName, pence: row.match.quotePence, when: row.match.quoteAvailability }, link)
    if (await sendEmail({ to: row.customer.email, ...email })) sent++
  }
  return { due: due.length, sent }
}

/**
 * Daily: the morning before the customer's start day, the trade gets the job, the address and the agreed price by
 * email, and a push with only the job type and district. Once per start day, claimed like the customer's reminder.
 */
export async function sendDayBeforeTradeReminders(link: (path: string) => string) {
  const tomorrow = new Date(Date.now() + DAY).toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
  const due = await db
    .select({ match: briefMatch, brief: jobBrief, customer: { name: user.name, email: user.email } })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(user, eq(user.id, jobBrief.userId))
    .where(and(eq(briefMatch.status, 'chosen'), eq(briefMatch.startOn, tomorrow), isNull(briefMatch.workStartedAt), isNull(briefMatch.outcome), isNull(briefMatch.tradeReminderSentAt)))
    .limit(200)
  let sent = 0
  for (const row of due) {
    const [claimed] = await db
      .update(briefMatch)
      .set({ tradeReminderSentAt: new Date() })
      .where(and(eq(briefMatch.id, row.match.id), eq(briefMatch.startOn, tomorrow), isNull(briefMatch.tradeReminderSentAt)))
      .returning({ id: briefMatch.id })
    if (!claimed) continue
    const [trade] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, row.match.tradeUserId)).limit(1)
    if (!trade) continue
    const title = redactContacts(row.brief.title).text
    const email = dayBeforeTradeEmail(
      { name: trade.name },
      { title, customerName: row.customer.name, phone: row.brief.phone, address: row.brief.address || row.brief.location, pence: row.match.quotePence, startOn: tomorrow },
      link,
    )
    if (await sendEmail({ to: trade.email, ...email })) sent++
    await sendPushTo([row.match.tradeUserId], { title: 'Job tomorrow', body: `${title} · ${row.brief.outward}`, url: '/trade?source=push#jobs', tag: `start-${row.match.id}` })
    await whatsappUsers([row.match.tradeUserId], 'job_tomorrow', [title, row.brief.outward])
  }
  return { due: due.length, sent }
}

/** Daily: asks customers chosen a few days ago whether the job went ahead. */
export async function sendFollowUps(link: (path: string) => string) {
  const due = await db
    .select({ brief: jobBrief, customer: { name: user.name, email: user.email }, businessName: tradeAccount.businessName })
    .from(briefMatch)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .innerJoin(user, eq(user.id, jobBrief.userId))
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .where(and(eq(briefMatch.status, 'chosen'), isNull(briefMatch.outcome), isNull(jobBrief.followupSentAt), lte(briefMatch.chosenAt, new Date(Date.now() - FOLLOW_UP_AFTER_DAYS * DAY))))
    .limit(200)
  let sent = 0
  for (const row of due) {
    const [claimed] = await db.update(jobBrief).set({ followupSentAt: new Date() }).where(and(eq(jobBrief.id, row.brief.id), isNull(jobBrief.followupSentAt))).returning()
    if (!claimed) continue
    if (await sendEmail({ to: row.customer.email, ...followUpEmail({ name: row.customer.name }, { title: row.brief.title, businessName: row.businessName }, link) })) sent++
  }
  return { due: due.length, sent }
}
