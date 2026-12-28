import { after } from 'next/server'
import { Resend } from 'resend'
import { siteOrigin } from '@/lib/check/public-report'
import { sendEmail } from '@/lib/email'
import { quoteInboxReplyEmail } from '@/lib/email-templates'
import { mailboxKey } from '@/lib/mailbox'
import { analyseQuote, pdfText, plainText, QUOTE_INBOX } from '@/lib/quote-inbox'
import { limited } from '@/lib/rate-limit'

// Resend's "email.received" webhook for the quote inbox (lib/quote-inbox.ts). Fails closed without the signing
// secret. It replies only to a sender whose mail passed SPF or DKIM, never to automated mail, and within per-sender
// and overall daily limits, so nobody can use it to send email to someone else. Nothing from the quote is stored.
export const maxDuration = 60

const MAX_PDF_BYTES = 5 * 1024 * 1024
const AUTOMATED = /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|bounce|bounces|notifications?)@/i

type Received = {
  from?: string
  to?: string[]
  subject?: string
  text?: string | null
  html?: string | null
  headers?: Record<string, string | string[]>
}

const header = (h: Received['headers'], name: string) => {
  const value = h?.[name] ?? h?.[name.toLowerCase()] ?? Object.entries(h ?? {}).find(([k]) => k.toLowerCase() === name)?.[1]
  // Only the topmost copy: the receiving server adds its own Authentication-Results above the message's headers,
  // and anything further down (or merged in) could have been written by the sender.
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

/**
 * The From address is really the sender's: DMARC passed (which checks alignment with From), or a DKIM signature
 * passed for the From domain itself. A pass for some other domain isn't enough, as anyone can sign their own mail.
 */
export function senderAuthenticated(authResults: string, from: string) {
  if (/\bdmarc=pass\b/.test(authResults)) return true
  const domain = from.split('@')[1] ?? ''
  if (!domain) return false
  for (const m of authResults.matchAll(/\bdkim=pass\b[^;]*?\bheader\.(?:d|i)=@?([a-z0-9.-]+)/g)) {
    if (domain === m[1] || domain.endsWith(`.${m[1]}`)) return true
  }
  return false
}

export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET
  const key = process.env.RESEND_API_KEY
  if (!secret || !key) return new Response('Not configured', { status: 503 })
  const payload = await req.text()
  const resend = new Resend(key)
  let event: { type?: string; data?: { email_id?: string; to?: string[]; from?: string } }
  try {
    event = resend.webhooks.verify({
      payload,
      headers: { id: req.headers.get('svix-id') ?? '', timestamp: req.headers.get('svix-timestamp') ?? '', signature: req.headers.get('svix-signature') ?? '' },
      webhookSecret: secret,
    }) as typeof event
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }
  if (event.type !== 'email.received' || !event.data?.email_id) return Response.json({ ok: true, ignored: true })
  const inbox = QUOTE_INBOX()
  if (!(event.data.to ?? []).some(to => to.toLowerCase().includes(inbox))) return Response.json({ ok: true, ignored: 'other-address' })
  const emailId = event.data.email_id
  // Webhooks can be delivered more than once: handle each email once.
  if (await limited(`quote-inbox:${emailId}`, 1, 7 * 86_400)) return Response.json({ ok: true, duplicate: true })
  const origin = siteOrigin(req)
  after(() => handle(resend, emailId, inbox, origin).catch(error => console.warn('[quote-inbox] failed:', error instanceof Error ? error.message : error)))
  return Response.json({ ok: true })
}

async function handle(resend: Resend, emailId: string, inbox: string, origin: string) {
  const { data } = (await resend.emails.receiving.get(emailId)) as { data: Received | null }
  if (!data?.from) return
  const from = data.from.trim().toLowerCase()
  const auth = header(data.headers, 'authentication-results').toLowerCase()
  const autoSubmitted = header(data.headers, 'auto-submitted').toLowerCase()
  const precedence = header(data.headers, 'precedence').toLowerCase()
  if (!senderAuthenticated(auth, from)) return console.warn('[quote-inbox] not replying: sender not authenticated')
  if ((autoSubmitted && autoSubmitted !== 'no') || /bulk|list|junk/.test(precedence) || AUTOMATED.test(from)) return
  if (from.endsWith(`@${inbox.split('@')[1]}`) || from.endsWith(`@${process.env.RESEND_EMAIL_DOMAIN?.trim().toLowerCase() ?? '\0'}`)) return
  if ((await limited(`quote-inbox-from:${mailboxKey(from)}`, 5, 86_400)) || (await limited('quote-inbox:all', 300, 86_400))) return

  let text = data.text?.trim() || plainText(data.html ?? '')
  const list = await resend.emails.receiving.attachments.list({ emailId }).catch(() => null)
  const pdfs = (list?.data?.data ?? []).filter(a => a.content_type === 'application/pdf' && (a.size ?? 0) <= MAX_PDF_BYTES).slice(0, 3)
  for (const pdf of pdfs) {
    const res = await fetch(pdf.download_url).catch(() => null)
    if (!res?.ok) continue
    const extracted = await pdfText(new Uint8Array(await res.arrayBuffer()))
    if (extracted) text += `\n\n${extracted}`
  }
  const analysis = await analyseQuote(text)
  await sendEmail({ to: from, ...quoteInboxReplyEmail(analysis, inbox, path => `${origin}${path}`) })
}
