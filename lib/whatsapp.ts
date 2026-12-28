import 'server-only'
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { whatsappOptin } from '@/lib/db/schema'

// Hobwell updates on WhatsApp (Meta's WhatsApp Business Cloud API), alongside the emails and browser notifications.
// Only for people who opted in, only Meta-approved "utility" templates. Link buttons open a fixed Hobwell page; the
// one action button ("Not for me" on new jobs) carries a signed token, never personal data. No contact details or
// customer information in a message. Off until the credentials are set.

const GRAPH = 'https://graph.facebook.com/v27.0'
const SITE = 'https://hobwell.co.uk'
const LANGUAGE = 'en_GB'
const FOOTER = 'Reply STOP to stop WhatsApp updates'

// Hobwell's own number uses the WA_* names; the WHATSAPP_* ones held Meta's test setup and are only a fallback.
const token = () => process.env.WA_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN
const phoneId = () => process.env.WA_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_NUMBER_ID
const accountId = () => process.env.WA_BUSINESS_ACCOUNT_ID || process.env.WHATSAPP_BUSINESS_ACCOUNT_ID
const hasCredentials = () => Boolean(token() && phoneId())

// Credentials alone aren't enough: nothing is offered or sent until Meta reports the sending number as CONNECTED
// and has approved every template Hobwell uses (in en_GB). Checked at most every 15 minutes.
let live: { ok: boolean; at: number } | null = null
export async function whatsappReady() {
  if (!hasCredentials() || !accountId()) return false
  if (live && Date.now() - live.at < 15 * 60_000) return live.ok
  try {
    const get = (path: string) => fetch(`${GRAPH}/${path}`, { headers: { Authorization: `Bearer ${token()}` }, signal: AbortSignal.timeout(5_000) })
    const [numberRes, templatesRes] = await Promise.all([get(`${phoneId()}?fields=status`), get(`${accountId()}/message_templates?fields=name,status,language&limit=200`)])
    const number = (await numberRes.json().catch(() => ({}))) as { status?: string }
    const templates = (await templatesRes.json().catch(() => ({}))) as { data?: { name: string; status: string; language: string }[] }
    const approved = new Set((templates.data ?? []).filter(t => t.status === 'APPROVED' && t.language === LANGUAGE).map(t => t.name))
    const allApproved = Object.values(TEMPLATES).every(t => approved.has(t.name))
    live = { ok: numberRes.ok && templatesRes.ok && number.status === 'CONNECTED' && allApproved, at: Date.now() }
  } catch {
    live = { ok: false, at: Date.now() - 14 * 60_000 }
  }
  return live.ok
}

/** The templates Hobwell sends. Their wording is approved by Meta, so a change here needs a new template name. */
export const TEMPLATES = {
  // "Not for me" passes on the job from inside WhatsApp (lib/whatsapp-actions.ts). v3: Meta classed v2's "New job near
  // you" as marketing, so this one reads as the account alert it is, about a request already matched to them.
  new_job: {
    name: 'hobwell_new_job_v3',
    body: 'Job alert from your Hobwell account: a customer’s request for {{1}} in {{2}} has been matched to you. The details are in your jobs if you’d like to quote, or tap Not for me to pass it on.',
    example: ['Leaking kitchen tap', 'HP13'],
    button: { text: 'See the job', path: '/trade?source=whatsapp#jobs' },
    quickReply: 'Not for me',
  },
  job_tomorrow: {
    name: 'hobwell_job_tomorrow',
    body: 'Reminder from Hobwell: {{1}} in {{2}} is booked for tomorrow. The customer’s details are in your jobs.',
    example: ['Leaking kitchen tap', 'HP13'],
    button: { text: 'Open my jobs', path: '/trade?source=whatsapp#jobs' },
  },
  // v2: Meta classed v1's "compare your quotes and choose" as marketing, so this one only states the update.
  quote_received: {
    name: 'hobwell_quote_received_v2',
    body: 'Update on your Hobwell job {{1}}: a quote for {{2}} has been added. It’s in your jobs with the other quotes for this job.',
    example: ['Leaking kitchen tap', '£140'],
    button: { text: 'Compare quotes', path: '/jobs?source=whatsapp' },
  },
} as const
export type TemplateKey = keyof typeof TEMPLATES

/** A UK mobile number in WhatsApp's format (447…), or null. Landlines can't receive WhatsApp. */
export function waNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? '').replace(/\(0\)/g, '').replace(/[^\d+]/g, '')
  const n = digits.startsWith('+') ? digits.slice(1) : digits.startsWith('00') ? digits.slice(2) : digits.startsWith('0') ? `44${digits.slice(1)}` : digits
  return /^447\d{9}$/.test(n) ? n : null
}

// Template values can't contain new lines, tabs or long runs of spaces, and are kept short.
const param = (text: string) => text.replace(/[\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 80) || '-'

async function graph(path: string, body: unknown) {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) console.warn('[whatsapp] request failed:', res.status, (await res.text().catch(() => '')).slice(0, 300))
  return res
}

async function sendTemplate(to: string, key: TemplateKey, values: string[], quickReplyPayload?: string | null) {
  const components: unknown[] = [{ type: 'body', parameters: values.map(text => ({ type: 'text', text: param(text) })) }]
  // The quick reply is button 0 (submitTemplates puts it first); its payload comes back in the webhook when tapped.
  if (quickReplyPayload) components.push({ type: 'button', sub_type: 'quick_reply', index: '0', parameters: [{ type: 'payload', payload: quickReplyPayload }] })
  const res = await graph(`${phoneId()}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: { name: TEMPLATES[key].name, language: { code: LANGUAGE }, components },
  })
  return res.ok
}

// "Not for me" tokens: which brief, signed for one business, so a tap can only ever pass on that business's own
// match. The key is derived from BETTER_AUTH_SECRET with its own label; without it, no token is sent.
const declineKey = () => {
  const secret = process.env.BETTER_AUTH_SECRET
  return secret ? Buffer.from(hkdfSync('sha256', secret, 'hobwell', 'whatsapp-decline-v1', 32)) : null
}
const declineSig = (key: Buffer, briefId: number, userId: string) => createHmac('sha256', key).update(`${briefId}:${userId}`).digest('base64url').slice(0, 22)

export function declineToken(briefId: number, userId: string) {
  const key = declineKey()
  return key ? `nj.${briefId}.${declineSig(key, briefId, userId)}` : null
}

/** The brief a "Not for me" token is for, if it was signed for this business. */
export function readDeclineToken(token: string, userId: string) {
  const match = /^nj\.(\d{1,10})\.([A-Za-z0-9_-]{22})$/.exec(token)
  const key = declineKey()
  if (!match || !key) return null
  const briefId = Number(match[1])
  const expected = Buffer.from(declineSig(key, briefId, userId))
  const given = Buffer.from(match[2])
  return expected.length === given.length && timingSafeEqual(expected, given) ? briefId : null
}

/** The businesses that turned WhatsApp on with this number (usually one). */
export async function usersForNumber(number: string) {
  return (await db.select({ userId: whatsappOptin.userId }).from(whatsappOptin).where(and(eq(whatsappOptin.phone, number), eq(whatsappOptin.on, true)))).map(r => r.userId)
}

/**
 * Sends a template to whichever of these people opted in. Never throws: email and notifications go out regardless.
 * declineBrief adds each business's own "Not for me" token, for templates with that button.
 */
export async function whatsappUsers(userIds: string[], key: TemplateKey, values: string[], options: { declineBrief?: number } = {}) {
  if (!userIds.length || !(await whatsappReady())) return 0
  try {
    const rows = await db.select({ userId: whatsappOptin.userId, phone: whatsappOptin.phone }).from(whatsappOptin).where(and(inArray(whatsappOptin.userId, userIds), eq(whatsappOptin.on, true)))
    const withButton = 'quickReply' in TEMPLATES[key] && options.declineBrief !== undefined
    const sent = await Promise.all(rows.map(r => sendTemplate(r.phone, key, values, withButton ? declineToken(options.declineBrief!, r.userId) : null).catch(() => false)))
    return sent.filter(Boolean).length
  } catch (error) {
    console.warn('[whatsapp] not sent:', error instanceof Error ? error.message : error)
    return 0
  }
}

/** A free-text reply, only allowed within 24 hours of the person messaging Hobwell. */
export async function replyText(to: string, text: string) {
  if (!hasCredentials()) return false
  return (await graph(`${phoneId()}/messages`, { messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }).catch(() => null))?.ok ?? false
}

/**
 * A message with one link button (WhatsApp's "cta_url" interactive message), also only within the 24-hour window.
 * The label shows on the button (WhatsApp allows 20 characters); the link must be https.
 */
export async function replyButton(to: string, body: string, label: string, url: string) {
  if (!hasCredentials() || !url.startsWith('https://')) return false
  const message = {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: { type: 'cta_url', body: { text: body.slice(0, 1024) }, action: { name: 'cta_url', parameters: { display_text: label.slice(0, 20), url } } },
  }
  return (await graph(`${phoneId()}/messages`, message).catch(() => null))?.ok ?? false
}

/** Turns updates on for this person's number. False when the number isn't a UK mobile. */
export async function optIn(userId: string, phone: string, source: 'brief' | 'trade') {
  const number = waNumber(phone)
  if (!number) return false
  await db
    .insert(whatsappOptin)
    .values({ userId, phone: number, on: true, source })
    .onConflictDoUpdate({ target: whatsappOptin.userId, set: { phone: number, on: true, source, updatedAt: new Date() } })
  return true
}

/** A tradesperson changed their profile phone: WhatsApp follows it, or switches off if it's no longer a UK mobile. */
export async function followPhoneChange(userId: string, phone: string) {
  const current = await whatsappStatus(userId)
  if (!current?.on) return
  const number = waNumber(phone)
  if (!number) return optOut(userId)
  if (number !== current.phone) await db.update(whatsappOptin).set({ phone: number, updatedAt: new Date() }).where(eq(whatsappOptin.userId, userId))
}

export async function optOut(userId: string) {
  await db.update(whatsappOptin).set({ on: false, updatedAt: new Date() }).where(eq(whatsappOptin.userId, userId))
}

export async function whatsappStatus(userId: string) {
  const [row] = await db.select({ phone: whatsappOptin.phone, on: whatsappOptin.on }).from(whatsappOptin).where(eq(whatsappOptin.userId, userId)).limit(1)
  return row ?? null
}

/** STOP or START sent from a number: changes everyone using that number. Returns how many were changed. */
export async function setByNumber(number: string, on: boolean) {
  const rows = await db
    .update(whatsappOptin)
    .set({ on, updatedAt: new Date() })
    .where(and(eq(whatsappOptin.phone, number), sql`${whatsappOptin.on} <> ${on}`))
    .returning({ userId: whatsappOptin.userId })
  return rows.length
}

export async function knownNumber(number: string) {
  const [row] = await db.select({ userId: whatsappOptin.userId }).from(whatsappOptin).where(eq(whatsappOptin.phone, number)).limit(1)
  return Boolean(row)
}

/** Meta signs each webhook with the app secret (X-Hub-Signature-256: sha256=<hex HMAC of the raw body>). */
export function validSignature(rawBody: string, header: string | null, secret = process.env.WHATSAPP_APP_SECRET) {
  if (!secret || !header?.startsWith('sha256=')) return false
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest()
  const given = Buffer.from(header.slice(7), 'hex')
  return given.length === expected.length && timingSafeEqual(given, expected)
}

/** Submits the templates above to Meta for approval (one-off setup; existing ones are left as they are). */
export async function submitTemplates() {
  const account = accountId()
  if (!hasCredentials() || !account) throw new Error('WhatsApp credentials are not set')
  const results: { name: string; status: number; detail: string }[] = []
  for (const t of Object.values(TEMPLATES)) {
    const res = await graph(`${account}/message_templates`, {
      name: t.name,
      language: LANGUAGE,
      category: 'UTILITY',
      components: [
        { type: 'BODY', text: t.body, example: { body_text: [t.example] } },
        { type: 'FOOTER', text: FOOTER },
        // Quick reply first, so it's button 0 when sending (sendTemplate).
        { type: 'BUTTONS', buttons: [...('quickReply' in t ? [{ type: 'QUICK_REPLY', text: t.quickReply }] : []), { type: 'URL', text: t.button.text, url: `${SITE}${t.button.path}` }] },
      ],
    })
    results.push({ name: t.name, status: res.status, detail: (await res.text().catch(() => '')).slice(0, 200) })
  }
  return results
}
