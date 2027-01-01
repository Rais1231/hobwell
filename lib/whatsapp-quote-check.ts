import 'server-only'
import { generateText } from 'ai'
import { checkPhone, nationalPhone } from '@/lib/check/phone-lookup'
import { quoteExtras, type Extra } from '@/lib/check/quote-extras'
import { checkInvoiceBank, payeeSentences, type InvoiceBank } from '@/lib/invoice-bank'
import { looksEdited, pdfFacts, type PdfFacts } from '@/lib/pdf-facts'
import { analyseQuote, pdfText, type QuoteAnalysis } from '@/lib/quote-inbox'
import { countDaily } from '@/lib/daily-count'
import { limited } from '@/lib/rate-limit'

// The quote checker on WhatsApp: a homeowner sends Hobwell's number a quote (pasted text, a PDF or a photo), a
// company number, or a company name, and gets the same company check and fair-price verdict as the email inbox
// (lib/quote-inbox.ts). The homeowner writes first, so the reply is an ordinary message inside WhatsApp's 24-hour
// service window: no template needed. Nothing from the quote is stored. Photos are read by an AI model through the
// AI Gateway, only to turn the photo into text.

const GRAPH = 'https://graph.facebook.com/v27.0'
const SITE = 'https://hobwell.co.uk'
const TAG = 'utm_source=whatsapp&utm_medium=quote-check'
const MAX_MEDIA = 10 * 1024 * 1024
const PHOTO_MODEL = 'anthropic/claude-sonnet-5.5'

const token = () => process.env.WA_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN

export type WhatsAppMedia = { id?: string; mime_type?: string }

/** Hobwell's WhatsApp number, shown where people check quotes. The link opens a chat with a first message typed. */
export const QUOTE_WHATSAPP = {
  display: '+44 7561 453337',
  link: `https://wa.me/447561453337?text=${encodeURIComponent('Hi Hobwell, can you check this quote for me?')}`,
}

/** Downloads a photo or document someone sent (WhatsApp keeps it for a short while). Null if too big or unavailable. */
async function mediaBytes(media: WhatsAppMedia) {
  if (!media.id || !/^\d{5,30}$/.test(media.id)) return null
  const auth = { Authorization: `Bearer ${token()}` }
  const info = (await (await fetch(`${GRAPH}/${media.id}`, { headers: auth, signal: AbortSignal.timeout(8_000) })).json().catch(() => null)) as { url?: string; file_size?: number; mime_type?: string } | null
  if (!info?.url || (info.file_size ?? 0) > MAX_MEDIA || !info.url.startsWith('https://')) return null
  const res = await fetch(info.url, { headers: auth, signal: AbortSignal.timeout(15_000) })
  if (!res.ok) return null
  const bytes = new Uint8Array(await res.arrayBuffer())
  return bytes.length <= MAX_MEDIA ? { bytes, mime: info.mime_type ?? media.mime_type ?? '' } : null
}

/** The text of a photographed quote, or '' if the photo isn't a quote or can't be read. */
async function photoText(bytes: Uint8Array, mime: string) {
  const { text } = await generateText({
    model: PHOTO_MODEL,
    system:
      'You transcribe photos of UK builders’ and tradespeople’s quotes, estimates and invoices into plain text, exactly as written: company name, company number, the work, prices and totals, VAT, payment terms. No commentary, no corrections, no summary. If the photo is not a quote, estimate or invoice, reply with exactly NOT_A_QUOTE.',
    messages: [{ role: 'user', content: [{ type: 'file', data: bytes, mediaType: mime }, { type: 'text', text: 'Transcribe this.' }] }],
    maxOutputTokens: 2000,
  })
  return text.trim() === 'NOT_A_QUOTE' ? '' : text
}

const BARE_NUMBER = /^\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\s*$/i
const BARE_NAME = /^\s*([A-Za-z0-9&'’.\- ]{2,60}\s(?:ltd|limited))\.?\s*$/i
// In a short message ("check 00628253", "is SC123456 ok?"): 8 digits or a prefixed number anywhere, but 6-7 digits
// only right after "company"/"reg", so part of a phone number (01494 555123) is never taken for one.
const NUMBER_IN_SHORT = /(?:\b(?:company|co|reg(?:istration)?|crn)\.?\s*(?:no\.?|number|num\.?)?\s*[:#]?\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\b|(?<!\d[\s-]?)\b((?:SC|NI|OC|SO|NC)\d{6}|\d{8})\b(?![\s-]?\d))/i
// Words around a name that aren't part of it: "can you check X Ltd please", "are X Ltd any good?".
const FILLER = /^(?:hi|hello|hey|please|pls|can you|could you|would you|check|look up|lookup|look at|vet|what about|what do you think of|is|are|have you heard of|any info on|info on|about|the company|company)\b[\s,:]*/i
const TRAILING = /[\s,]*(?:please|pls|thanks|thank you|any good|ok|okay|legit|safe|reliable|real|trustworthy|for me|for us)?[\s?!.]*$/i

/** A company number or "… Ltd" name in a short, casual message, or nulls. */
export function companyInShortMessage(t: string) {
  const text = t.replace(/\s+/g, ' ').trim()
  const exactNumber = BARE_NUMBER.exec(text)?.[1]
  if (exactNumber) return { number: exactNumber, name: null }
  if (text.length > 120) return { number: null, name: null }
  const m = NUMBER_IN_SHORT.exec(text)
  if (m) return { number: m[1] ?? m[2], name: null }
  let rest = text
  for (let i = 0; i < 4; i++) rest = rest.replace(FILLER, '')
  for (let i = 0; i < 3; i++) rest = rest.replace(TRAILING, '')
  return { number: null, name: BARE_NAME.exec(rest)?.[1] ?? null }
}

export type QuoteReply = { text: string; button?: { body: string; label: string; url: string } }

// The one-tap next step after a verdict. For a business Hobwell hasn't checked, a ready-written message to the builder
// (wa.me opens WhatsApp's own contact picker), asking for proof of insurance and offering their free Hobwell page as
// the easy way to share it. For a checked business, its record.
export function replyButtonFor(a: QuoteAnalysis): QuoteReply['button'] {
  if (!a.readable) return undefined
  const c = a.company
  if (c?.onHobwell) return { body: 'This business is checked on Hobwell. See its ID, insurance and registrations, and what customers say:', label: 'See their record', url: `${SITE}/check/${c.number}?${TAG}` }
  if (c && !c.trading) return undefined
  const link = c
    ? `${SITE}/business?claim=${encodeURIComponent(c.number)}&asked=1&utm_source=homeowner&utm_medium=whatsapp&utm_campaign=quote_check`
    : `${SITE}/business?quoted=1&utm_source=homeowner&utm_medium=whatsapp&utm_campaign=quote_check`
  const message = `Hi, thanks for the quote. Before I go ahead, could I see proof of your insurance? If it’s easier than sending certificates over, you can add your ID and insurance to your free Hobwell page, and I’ll see they’ve been checked: ${link}`
  return { body: 'Send the builder a ready-written message from your WhatsApp: it asks for proof of insurance, and gives them a free, easy way to share it. You can edit it before sending.', label: 'Message the builder', url: `https://wa.me/?text=${encodeURIComponent(message)}` }
}

const AD_REF = /\(ref ([A-Za-z0-9]{2,6})\)\s*$/

/** The chat link an ad uses: the code lets the dashboard count chats per ad. */
export const adChatLink = (ref: string) => `https://wa.me/447561453337?text=${encodeURIComponent(`Hi Hobwell, can you check a builder’s quote for me? (ref ${ref})`)}`

export const HELP =
  'Hi, this is Hobwell. Send me a quote you’ve been given and I’ll check it before you pay a deposit:\n\n' +
  '• paste the quote’s text, or send the PDF or a clear photo\n' +
  '• or just send the company’s name (ending in Ltd) or its company number\n\n' +
  'I’ll reply with what the official register shows about the company and whether the price is fair for the job. Free, and nothing you send is kept.\n\nSave this number for next time: https://hobwell.co.uk/hobwell.vcf'

/** What to reply to one message, or null if there's nothing to say (a sticker, a reaction). */
export async function whatsappQuoteReply(number: string, m: { type?: string; text?: string; image?: WhatsAppMedia; document?: WhatsAppMedia }): Promise<QuoteReply | null> {
  let text = ''
  let facts: PdfFacts | null = null
  if (m.type === 'text') {
    const t = (m.text ?? '').trim()
    // A click-to-WhatsApp ad opens the chat with its code typed in ("… (ref FB1)"), so each ad's chats are counted.
    const adRef = AD_REF.exec(t)?.[1]?.toUpperCase()
    if (adRef && t.length < 120) {
      await countDaily(`whatsapp:ad-${adRef}`)
      return { text: HELP }
    }
    // Just a phone number ("who is 07…?"): what kind of number it is, and the checked business it belongs to, if any.
    if (t.length < 40 && nationalPhone(t.replace(/^(?:who\s+is|who'?s|check)\s+/i, '').replace(/[?.!]+$/, ''))) {
      await countDaily('whatsapp:phone')
      if (await limited(`wa-phone:${number}`, 10)) return { text: 'You’ve checked a lot of numbers in a short time. Please try again later.' }
      const r = await checkPhone(t.replace(/^(?:who\s+is|who'?s|check)\s+/i, '').replace(/[?.!]+$/, '')).catch(() => null)
      if (r) {
        const b = r.businesses.length === 1 ? r.businesses[0] : null
        const links = b ? `\n\nTheir record: https://hobwell.co.uk/r/${b.id}${b.companyNumber ? `\nCompany check: https://hobwell.co.uk/check/${b.companyNumber}` : ''}` : ''
        return { text: `${r.warning ? '*Worth checking:* ' : ''}${r.text}${links}\n\nSend me their company name, or paste their quote, and I’ll check that too.` }
      }
    }
    const { number: bareNumber, name: bareName } = companyInShortMessage(t)
    if (bareNumber || bareName) await countDaily('whatsapp:company')
    if (bareNumber) text = `Company number ${bareNumber.toUpperCase()} (sent on WhatsApp for a company check)`
    else if (bareName) text = `${bareName.replace(/\blimited\b/i, 'Limited').replace(/\bltd\b/i, 'Ltd')} (sent on WhatsApp for a company check)`
    else if (t.replace(/\s+/g, ' ').length < 30) {
      await countDaily('whatsapp:hello')
      return { text: HELP }
    } else {
      await countDaily('whatsapp:text')
      text = t
    }
  } else if (m.type === 'document' || m.type === 'image') {
    const media = await mediaBytes((m.type === 'document' ? m.document : m.image) ?? {})
    if (!media) return { text: 'Sorry, I couldn’t open that file. Please send it again, or paste the quote’s text instead.' }
    if (m.type === 'document' && /pdf/i.test(media.mime)) {
      await countDaily('whatsapp:pdf')
      ;[text, facts] = await Promise.all([pdfText(new Uint8Array(media.bytes)).then(t => t ?? ''), pdfFacts(new Uint8Array(media.bytes))])
    }
    else if (/^image\/(jpeg|png|webp)$/i.test(media.mime) || m.type === 'image') {
      // Reading a photo costs a model call, so each number gets a few an hour and the whole service a daily cap.
      if ((await limited(`whatsapp-photo:${number}`, 5, 3600)) || (await limited('whatsapp-photo:all', 300, 86_400)))
        return { text: 'I’ve read a lot of photos just now. Please paste the quote’s text or send the PDF instead, or try the photo again later.' }
      await countDaily('whatsapp:photo')
      text = await photoText(media.bytes, /^image\//i.test(media.mime) ? media.mime : 'image/jpeg').catch(() => '')
    } else return { text: 'I can read PDFs and photos of quotes. Please send the quote as a PDF or a photo, or paste its text.' }
    if (!text.trim())
      return {
        text: m.type === 'image'
          ? 'I couldn’t read a quote in that photo. Try a clear, straight-on photo of the printed quote in good light, or paste its text.'
          : 'I couldn’t find any text in that PDF (it may be a scan). Send a photo of it instead, or paste the quote’s text.',
      }
  } else return null
  const analysis = await analyseQuote(text)
  const bank = await checkInvoiceBank(text, analysis.company?.number ?? null, analysis.company?.name ?? null).catch(() => ({ found: false, result: null }) as InvoiceBank)
  const extras = await quoteExtras(text, analysis.company?.name ?? null).catch(() => [] as Extra[])
  return { text: formatReply(analysis, { pdf: facts, bank, extras }), button: replyButtonFor(analysis) }
}

const companyKey = (name: string) => name.toLowerCase().replace(/&/g, 'and').replace(/\b(the|ltd|limited|llp|plc|co|company|uk)\b|[^a-z0-9]/g, '')

/** The verdict as a WhatsApp message: short paragraphs, *bold* for the headline, one link per check. */
export function formatReply(a: QuoteAnalysis, evidence: { pdf?: PdfFacts | null; bank?: InvoiceBank; extras?: Extra[] } = {}) {
  const out: string[] = []
  if (!a.readable) return HELP
  const warnings: string[] = []
  if (looksEdited(evidence.pdf ?? null))
    warnings.push(`*Check the bank details by phone.* This PDF ${evidence.pdf?.madeWith ? `was made with ${evidence.pdf.madeWith}, then ` : ''}changed afterwards${evidence.pdf?.editedWith ? ` with ${evidence.pdf.editedWith}` : ''}. That can be innocent, but fake invoices are usually a real one with the bank details edited.`)
  for (const x of evidence.extras ?? []) warnings.push(x.serious ? `*Worth checking:* ${x.text}` : x.text)
  const madeBy = evidence.pdf?.madeBy
  if (madeBy && a.company && companyKey(madeBy) !== companyKey(a.company.name))
    warnings.push(`*Worth checking:* the PDF’s own details say it was made by “${madeBy}”, not ${a.company.name}. That can be innocent, such as a template from another firm or an accountant’s software, but a fake invoice is often another business’s file with the details changed. Check the bank details by phone before paying.`)
  if (evidence.bank?.result === 'no-match') warnings.push('*Don’t pay yet:* the bank details don’t match the account Hobwell has checked for this business. Call them on a number you already trust and confirm.')
  const payee = evidence.bank ? payeeSentences(evidence.bank) : []
  for (const x of payee) if (x.serious) warnings.push(`*Don’t pay yet:* ${x.text}`)
  if (a.company) {
    const c = a.company
    out.push(`*${c.name}* (company ${c.number}): ${c.label}. ${c.summary}`)
    out.push(...warnings)
    if (evidence.bank?.result === 'match') out.push('The bank details match the account Hobwell has checked for this business.')
    for (const x of payee) if (!x.serious) out.push(x.text)
    if (c.warnings.length) out.push(`Worth asking about: ${c.warnings.join('; ')}.`)
    if (c.onHobwell) out.push('Good news: this business is checked on Hobwell, including its ID, insurance and trade registrations.')
    else if (c.trading) out.push('Hobwell hasn’t checked their ID or insurance yet. You can ask them to get checked before you pay, free for them:')
    out.push(`${SITE}/check/${c.number}?${TAG}${!c.onHobwell && c.trading ? '#ask-section' : ''}`)
  } else if (warnings.length) {
    out.push(...warnings)
  } else if (a.companyNotFound) {
    out.push('I couldn’t find a limited company in that. Ask them for their company number (limited companies must show it on quotes and invoices). If they’re a sole trader they won’t be on the register, so ask for proof of insurance and a fixed address.')
  }
  if (a.check) {
    const c = a.check
    out.push(`*${c.headline}.* The typical UK range for “${c.job.name}” is £${c.low.toLocaleString('en-GB')}–£${c.high.toLocaleString('en-GB')}. ${c.detail}`)
    out.push(`${SITE}/tools/quote-analyser?job=${encodeURIComponent(c.job.slug)}&price=${c.price}&${TAG}`)
  } else if (a.price) {
    out.push(`I found a total of £${a.price.toLocaleString('en-GB')}, but couldn’t match the job to one of our UK price ranges. Pick the job here to see how it compares:`)
    out.push(`${SITE}/tools/quote-analyser?${TAG}#price=${a.price}`)
  }
  if (a.claims.length) out.push(`The quote mentions ${a.claims.join(' and ')}. Look them up on that official register before work starts: for some work, like gas, it’s a legal requirement.`)
  out.push('Paying a deposit? Keep it to what’s needed for materials, and pay by credit card where you can: for £100 to £30,000, Section 75 means the card company shares responsibility.')
  out.push('Forward this to your builder or anyone helping you decide. Know someone getting quotes? Send them this number: https://wa.me/447561453337\n\nSave Hobwell to your contacts: https://hobwell.co.uk/hobwell.vcf. Send me your next quote any time; nothing you send is kept.')
  return out.join('\n\n').slice(0, 4000)
}
