import { after } from 'next/server'
import { Resend } from 'resend'
import { siteOrigin } from '@/lib/check/public-report'
import { sendEmail } from '@/lib/email'
import { quoteInboxReplyEmail } from '@/lib/email-templates'
import { readOriginalEmail, type EmailProof } from '@/lib/email-proof'
import { quoteExtras } from '@/lib/check/quote-extras'
import { checkInvoiceBank } from '@/lib/invoice-bank'
import { mailboxKey } from '@/lib/mailbox'
import { looksEdited, pdfFacts, type PdfFacts } from '@/lib/pdf-facts'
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
  const attachments = list?.data?.data ?? []
  const download = async (url: string) => {
    const res = await fetch(url).catch(() => null)
    return res?.ok ? new Uint8Array(await res.arrayBuffer()) : null
  }
  const pdfBytes: Uint8Array[] = []
  // The builder's own email, forwarded as an attachment: verify its signature and read the quote inside it.
  let proof: EmailProof | null = null
  const eml = attachments.find(a => (a.content_type === 'message/rfc822' || /\.eml$/i.test(a.filename ?? '')) && (a.size ?? 0) <= MAX_PDF_BYTES)
  if (eml) {
    const bytes = await download(eml.download_url)
    const original = bytes ? await readOriginalEmail(Buffer.from(bytes)) : null
    if (original) {
      proof = original.proof
      text = `${original.text}\n\n${text}`
      pdfBytes.push(...original.pdfs)
    }
  }
  for (const pdf of attachments.filter(a => a.content_type === 'application/pdf' && (a.size ?? 0) <= MAX_PDF_BYTES).slice(0, 3)) {
    const bytes = await download(pdf.download_url)
    if (bytes) pdfBytes.push(bytes)
  }
  const facts: PdfFacts[] = []
  for (const bytes of pdfBytes.slice(0, 3)) {
    const [extracted, f] = await Promise.all([pdfText(new Uint8Array(bytes)), pdfFacts(bytes)])
    if (extracted) text += `\n\n${extracted}`
    if (f) facts.push(f)
  }
  const analysis = await analyseQuote(text)
  const bank = await checkInvoiceBank(text, analysis.company?.number ?? null, analysis.company?.name ?? null)
  const extras = await quoteExtras(text, analysis.company?.name ?? null, proof?.fromDomain && !proof.freeMail ? [proof.fromDomain] : []).catch(() => [])
  const pdf = facts.find(looksEdited) ?? facts[0] ?? null
  await sendEmail({ to: from, ...quoteInboxReplyEmail(analysis, inbox, path => `${origin}${path}`, { proof, pdf, bank, extras }) })
}
