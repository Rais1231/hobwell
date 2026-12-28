import { timingSafeEqual } from 'node:crypto'
import { after } from 'next/server'
import { limited } from '@/lib/rate-limit'
import { knownNumber, replyButton, replyText, setByNumber, validSignature, waNumber } from '@/lib/whatsapp'
import { declineFromWhatsApp } from '@/lib/whatsapp-actions'
import { whatsappQuoteReply, type WhatsAppMedia } from '@/lib/whatsapp-quote-check'

// Meta's WhatsApp webhook. GET is the one-off subscription check; POST carries incoming messages: STOP and START,
// "Not for me" taps on new-job messages, and everything else goes to the quote checker (lib/whatsapp-quote-check.ts).
// Fails closed: nothing is accepted without WHATSAPP_VERIFY_TOKEN / WHATSAPP_APP_SECRET.

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function GET(req: Request) {
  const token = process.env.WHATSAPP_VERIFY_TOKEN
  const params = new URL(req.url).searchParams
  const given = params.get('hub.verify_token') ?? ''
  if (!token || params.get('hub.mode') !== 'subscribe' || !same(given, token)) return new Response('Forbidden', { status: 403 })
  return new Response(params.get('hub.challenge') ?? '', { headers: { 'Content-Type': 'text/plain' } })
}

type Incoming = { from?: string; type?: string; text?: { body?: string }; button?: { text?: string; payload?: string }; image?: WhatsAppMedia; document?: WhatsAppMedia }
type Payload = { entry?: { changes?: { value?: { messages?: Incoming[] } }[] }[] }

const STOP = /^\s*(stop|unsubscribe|cancel|end|quit|stop all)\s*[.!]?\s*$/i
const START = /^\s*(start|unstop|resume)\s*[.!]?\s*$/i

export async function POST(req: Request) {
  if (!process.env.WHATSAPP_APP_SECRET) return new Response('Not configured', { status: 503 })
  const raw = await req.text()
  if (!validSignature(raw, req.headers.get('x-hub-signature-256'))) return new Response('Invalid signature', { status: 401 })
  let payload: Payload
  try {
    payload = JSON.parse(raw) as Payload
  } catch {
    return new Response('Bad request', { status: 400 })
  }
  const messages = (payload.entry ?? []).flatMap(e => (e.changes ?? []).flatMap(c => c.value?.messages ?? [])).slice(0, 20)
  after(async () => {
    for (const m of messages) await handle(m).catch(error => console.warn('[whatsapp] message not handled:', error instanceof Error ? error.message : error))
  })
  // Meta retries anything that isn't a 200, so acknowledge straight away.
  return Response.json({ ok: true })
}

async function handle(m: Incoming) {
  const number = waNumber(m.from ? `+${m.from}` : '')
  if (!number) return
  const text = (m.text?.body ?? m.button?.text ?? '').slice(0, 200)
  const fullText = (m.text?.body ?? '').slice(0, 20_000)
  if (await limited(`whatsapp-in:${number}`, 10, 3600)) return
  const payload = (m.button?.payload ?? '').slice(0, 100)
  if (m.type === 'button' && payload.startsWith('nj.')) {
    const result = await declineFromWhatsApp(number, payload)
    if (result === 'declined') await replyText(number, 'Done: you’ve passed on that job, so it can go to another checked business. New jobs will keep coming here.')
    else if (result === 'not-open') await replyText(number, 'That job isn’t open to pass on any more (the customer may already be choosing). Open your jobs on Hobwell to see where it stands.')
    return
  }
  if (STOP.test(text)) {
    await setByNumber(number, false)
    await replyText(number, 'Done: you won’t get Hobwell updates on WhatsApp now. Your emails carry on as normal. Reply START to turn WhatsApp updates back on.')
  } else if (START.test(text)) {
    const changed = await setByNumber(number, true)
    if (changed || (await knownNumber(number))) await replyText(number, 'WhatsApp updates from Hobwell are back on. Reply STOP at any time to turn them off.')
  } else {
    // Anything else is a quote, a company or a question for the quote checker.
    const reply = await whatsappQuoteReply(number, { type: m.type, text: fullText, image: m.image, document: m.document })
    if (!reply) return
    const known = await knownNumber(number)
    await replyText(number, known ? `${reply.text}\n\nReply STOP to stop Hobwell updates on WhatsApp.` : reply.text)
    if (reply.button) await replyButton(number, reply.button.body, reply.button.label, reply.button.url)
  }
}
