import 'server-only'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import type { QuoteView } from '@/lib/shared-quotes'

// /q/<id>/pdf: a printable copy of a quote link, for customers who want it on file or to forward. It shows only what
// the quote page shows (never the business's or customer's contact details), and like that page it never invites the
// customer to get other quotes. The footer's invite is for other tradespeople.

const A4 = { width: 595.28, height: 841.89 }
const MARGIN = 56
const INK = rgb(0x26 / 255, 0x3e / 255, 0x34 / 255)
const MUTED = rgb(0x5e / 255, 0x6a / 255, 0x5b / 255)
const BRAND = rgb(0x24 / 255, 0x4b / 255, 0x3d / 255)
const LINE = rgb(0xdd / 255, 0xe2 / 255, 0xd5 / 255)
const WHITE = rgb(1, 1, 1)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const longDate = (iso: string | null) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

const STATUS: Record<string, string> = {
  expired: 'This quote has expired.',
  withdrawn: 'The business has withdrawn this quote.',
  accepted: 'Accepted by the customer.',
  done: 'Marked done by the business.',
  confirmed: 'Done as quoted, confirmed by the customer.',
  problem: 'The customer reported a problem with this job.',
}

/** The standard PDF fonts only cover Windows-1252, so swap anything else for something close, or drop it. */
export function printable(font: PDFFont, text: string) {
  const supported = new Set(font.getCharacterSet())
  return text
    .replace(/[\u2018\u2019\u201B]/g, '’')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '–')
    .replace(/\u00A0|\u202F|\t/g, ' ')
    .split('')
    .map(ch => (ch === '\n' || supported.has(ch.codePointAt(0) ?? 0) ? ch : ''))
    .join('')
    // Dropped characters (usually emoji) leave gaps: "each day 👍." would print as "each day .".
    .replace(/ {2,}/g, ' ')
    .replace(/ +([.,;:!?)])/g, '$1')
}

/** Word-wraps text to a width, keeping the writer's own line breaks. */
export function wrap(font: PDFFont, size: number, text: string, width: number) {
  const lines: string[] = []
  for (const paragraph of printable(font, text).split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue }
      if (line) lines.push(line)
      // A single word wider than the line (a long URL) is broken by characters.
      let rest = word
      while (font.widthOfTextAtSize(rest, size) > width) {
        let cut = rest.length
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--
        lines.push(rest.slice(0, cut))
        rest = rest.slice(cut)
      }
      line = rest
    }
    lines.push(line)
  }
  return lines
}

export async function quotePdf(quote: QuoteView, origin: string) {
  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const b = quote.business
  doc.setTitle(`Quote: ${quote.title}`)
  doc.setAuthor(b.name)
  doc.setCreator('Hobwell')
  doc.setProducer('Hobwell')

  const width = A4.width - MARGIN * 2
  let page: PDFPage = doc.addPage([A4.width, A4.height])
  let y = A4.height - MARGIN

  const newPage = () => {
    page = doc.addPage([A4.width, A4.height])
    y = A4.height - MARGIN
  }
  /** Text at the cursor, wrapped, moving to a new page when the footer would be reached. */
  const text = (value: string, opts: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; gap?: number; lineHeight?: number } = {}) => {
    const size = opts.size ?? 11
    const font = opts.font ?? regular
    const lineHeight = opts.lineHeight ?? size * 1.45
    for (const line of wrap(font, size, value, width)) {
      if (y - lineHeight < MARGIN + 40) newPage()
      y -= lineHeight
      page.drawText(line, { x: MARGIN, y, size, font, color: opts.color ?? INK })
    }
    y -= opts.gap ?? 0
  }
  const rule = (gap = 14) => {
    y -= gap
    page.drawLine({ start: { x: MARGIN, y }, end: { x: A4.width - MARGIN, y }, thickness: 0.75, color: LINE })
    y -= gap
  }

  // Header: the business, and the quote's reference and dates on the right.
  const right = (value: string, at: number, font = regular, size = 9, color = MUTED) => {
    const line = printable(font, value)
    page.drawText(line, { x: A4.width - MARGIN - font.widthOfTextAtSize(line, size), y: at, size, font, color })
  }
  right('QUOTE', y - 10, bold, 9, BRAND)
  right(`Ref ${quote.id}`, y - 24)
  right(`Sent ${longDate(quote.createdAt)}`, y - 37)
  const headerWidth = width - 150
  for (const line of wrap(bold, 18, b.name, headerWidth)) {
    y -= 24
    page.drawText(line, { x: MARGIN, y, size: 18, font: bold, color: INK })
  }
  const sub = [b.trade, b.companyNumber && !b.companyBlocked ? `Limited company ${b.companyNumber}` : null].filter(Boolean).join(' · ')
  if (sub) { y -= 16; page.drawText(printable(regular, sub), { x: MARGIN, y, size: 10, font: regular, color: MUTED }) }
  y = Math.min(y, A4.height - MARGIN - 44)
  rule(16)

  // The job.
  text(quote.title, { size: 15, font: bold, gap: 6 })
  if (quote.details) text(quote.details, { size: 11, color: INK, gap: 4 })

  // The price, in a band like the quote page.
  const band = 74
  if (y - band - 16 < MARGIN + 40) newPage()
  y -= 16
  page.drawRectangle({ x: MARGIN, y: y - band, width, height: band, color: BRAND })
  page.drawText('Price', { x: MARGIN + 18, y: y - 22, size: 10, font: regular, color: WHITE })
  page.drawText(printable(bold, pounds(quote.pricePence)), { x: MARGIN + 18, y: y - 50, size: 24, font: bold, color: WHITE })
  const terms = `${quote.includesVat ? 'Including VAT, if they charge it' : 'Plus VAT'} · valid until ${longDate(quote.validUntil)}`
  const termsLine = printable(regular, terms)
  page.drawText(termsLine, { x: A4.width - MARGIN - 18 - regular.widthOfTextAtSize(termsLine, 10), y: y - 50, size: 10, font: regular, color: WHITE })
  y -= band
  if (STATUS[quote.status]) { y -= 6; text(STATUS[quote.status], { size: 10, font: bold, color: MUTED }) }

  // What Hobwell checked.
  rule(18)
  text('Checked by Hobwell', { size: 12, font: bold, gap: 4 })
  if (b.credentials.length) {
    for (const c of b.credentials) {
      const detail = [c.scheme, c.checkedOn ? `checked ${longDate(c.checkedOn)}` : null, c.expiresOn ? `valid until ${longDate(c.expiresOn)}` : null].filter(Boolean).join(' · ')
      text(`• ${c.label}${detail ? ` (${detail})` : ''}`, { size: 10, gap: 1 })
    }
  } else {
    text('No current checks.', { size: 10, color: MUTED })
  }
  if (b.companyNumber && b.companyBlocked) text(`Companies House shows company ${b.companyNumber} isn’t currently trading. Check before paying anything.`, { size: 10, font: bold, color: MUTED, gap: 2 })
  y -= 6
  text('Hobwell checks these against the official registers and documents. Hobwell doesn’t take payment for this job: you pay the business directly.', { size: 9, color: MUTED })

  // How to accept.
  rule(18)
  text(quote.status === 'sent' ? 'To accept, or to see the latest version of this quote:' : 'See the latest version of this quote:', { size: 10, color: MUTED })
  const url = `${origin}/q/${quote.id}`
  const linkTop = y
  text(url, { size: 11, font: bold, color: BRAND })
  page.node.addAnnot(
    doc.context.register(
      doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [MARGIN, y - 3, MARGIN + bold.widthOfTextAtSize(printable(bold, url), 11), linkTop], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: doc.context.obj(url) } }),
    ),
  )

  // Footer on every page: a subtle "Powered by", and an invite for other tradespeople.
  const pages = doc.getPages()
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: MARGIN, y: MARGIN + 18 }, end: { x: A4.width - MARGIN, y: MARGIN + 18 }, thickness: 0.5, color: LINE })
    p.drawText('Powered by Hobwell · hobwell.co.uk', { x: MARGIN, y: MARGIN, size: 8, font: regular, color: MUTED })
    const invite = printable(regular, `Tradespeople: send quotes like this free, no lead fees · hobwell.co.uk/join${pages.length > 1 ? `   ${i + 1}/${pages.length}` : ''}`)
    p.drawText(invite, { x: A4.width - MARGIN - regular.widthOfTextAtSize(invite, 8), y: MARGIN, size: 8, font: regular, color: MUTED })
  })

  return doc.save()
}

/** "Quote-Oak-and-Form-kitchen-tap.pdf" */
export function quotePdfName(quote: QuoteView) {
  const slug = (s: string) => s.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 40)
  return `Quote-${slug(quote.business.name) || 'business'}-${slug(quote.title) || quote.id}.pdf`
}
