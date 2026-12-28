import 'server-only'
import { inArray, sql } from 'drizzle-orm'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import QRCode from 'qrcode'
import { getProfile, normaliseNumber, type Address } from '@/lib/check/companies-house'
import { db } from '@/lib/db'
import { companyPost, tradeAccount, tradeOutreach } from '@/lib/db/schema'
import { newTradeCompanies } from '@/lib/new-trades'
import { printable, wrap } from '@/lib/quote-pdf'

// Postcards to trade companies registered in Hobwell's towns in the last few weeks. A new company's name, number and
// registered office are public on Companies House, and each already has a Hobwell check page. Staff print the cards at
// home (four to an A4 sheet, one-sided) and post or hand-deliver them: no print service, nothing to pay but stamps.
//
// The QR goes to /pc/<number>, which counts the scan and forwards to the check page with postcard ad tags, so a claim
// that follows is credited to the postcard in "Where sign-ups came from". Every card says how to stop post from
// Hobwell (/no-post), and companies that asked, or have already joined, are never offered again.

const WINDOW_DAYS = 28
export const MAX_PER_PRINT = 40

export type PostcardCompany = {
  number: string
  name: string
  trade: string
  town: string
  registered: string
  printedAt: string | null
  scans: number
  joined: boolean
}

export async function postcardCandidates(now = new Date()): Promise<PostcardCompany[]> {
  const found = await newTradeCompanies(WINDOW_DAYS, now)
  if (!found.length) return []
  const numbers = found.map(f => f.number)
  const [posts, joined] = await Promise.all([
    db.select().from(companyPost).where(inArray(companyPost.companyNumber, numbers)),
    db.select({ number: tradeAccount.companyNumber }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, numbers)),
  ])
  const post = new Map(posts.map(p => [p.companyNumber, p]))
  const joinedSet = new Set(joined.map(j => j.number))
  return found
    .filter(f => !post.get(f.number)?.optedOutAt)
    .map(f => ({
      number: f.number,
      name: f.name,
      trade: f.trade,
      town: f.town,
      registered: f.registered,
      printedAt: post.get(f.number)?.printedAt?.toISOString() ?? null,
      scans: post.get(f.number)?.scans ?? 0,
      joined: joinedSet.has(f.number),
    }))
}

/** How the postcards are doing, from the database alone (no Companies House search), for the top of the admin section. */
export async function postcardStats() {
  const [row] = await db
    .select({
      printed: sql<number>`count(*) filter (where ${companyPost.printedAt} is not null)::int`,
      printedLast30: sql<number>`count(*) filter (where ${companyPost.printedAt} > now() - interval '30 days')::int`,
      scanned: sql<number>`count(*) filter (where ${companyPost.printedAt} is not null and ${companyPost.scans} > 0)::int`,
      claimed: sql<number>`count(*) filter (where ${companyPost.printedAt} is not null and exists (select 1 from ${tradeAccount} where ${tradeAccount.companyNumber} = ${companyPost.companyNumber}))::int`,
      optedOut: sql<number>`count(*) filter (where ${companyPost.optedOutAt} is not null)::int`,
      lastPrintedAt: sql<string | null>`max(${companyPost.printedAt})`,
    })
    .from(companyPost)
  return { ...row, lastPrintedAt: row.lastPrintedAt ? new Date(row.lastPrintedAt).toISOString() : null }
}

/** Of these companies, the ones that could still be sent a card: not printed, not opted out, not joined. */
export async function unsentPostcards(numbers: string[]) {
  if (!numbers.length) return []
  const [posts, joined] = await Promise.all([
    db.select({ number: companyPost.companyNumber }).from(companyPost).where(inArray(companyPost.companyNumber, numbers)),
    db.select({ number: tradeAccount.companyNumber }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, numbers)),
  ])
  const done = new Set([...posts.map(p => p.number), ...joined.map(j => j.number)])
  return numbers.filter(n => !done.has(n))
}

/** A QR scan from a postcard. Only companies we actually printed a card for are counted. */
export async function recordScan(number: string) {
  await db
    .update(companyPost)
    .set({ scans: sql`${companyPost.scans} + 1`, firstScanAt: sql`coalesce(${companyPost.firstScanAt}, now())` })
    .where(sql`${companyPost.companyNumber} = ${number} and ${companyPost.printedAt} is not null`)
}

export async function optOut(raw: unknown) {
  const number = typeof raw === 'string' ? normaliseNumber(raw.slice(0, 20)) : null
  if (!number) return false
  await db
    .insert(companyPost)
    .values({ companyNumber: number, optedOutAt: new Date() })
    .onConflictDoUpdate({ target: companyPost.companyNumber, set: { optedOutAt: sql`coalesce(${companyPost.optedOutAt}, now())` } })
  return true
}

const titleCase = (text: string) => text.toLowerCase().replace(/\b([a-z])/g, letter => letter.toUpperCase())

function addressLines(name: string, address: Address) {
  const street = [address.premises, address.address_line_1].filter(Boolean).join(' ')
  return ['The Directors', name, street, address.address_line_2, address.locality, address.postal_code?.toUpperCase()]
    .map(line => (line ?? '').trim())
    .filter(Boolean)
    .map((line, i) => (i < 2 || /\d[A-Z]{2}$/.test(line) ? line : titleCase(line)))
}

type Card = { number: string; name: string; address: string[] }
export type PostcardSkip = { number: string; reason: 'invalid' | 'opted-out' | 'joined' | 'not-found' | 'not-active' | 'no-address' | 'unavailable' }

/** Looks each company up again (it may have closed or moved), then prints the cards and records them as printed. */
export async function postcardsPdf(rawNumbers: unknown, origin: string) {
  const asked = Array.isArray(rawNumbers) ? rawNumbers.slice(0, MAX_PER_PRINT) : []
  const skipped: PostcardSkip[] = []
  const numbers = [...new Set(asked.map(n => (typeof n === 'string' ? normaliseNumber(n.slice(0, 20)) : null)))]
  if (numbers.includes(null)) skipped.push({ number: '', reason: 'invalid' })
  const valid = numbers.filter((n): n is string => Boolean(n))
  if (!valid.length) return { pdf: null, printed: [], skipped }

  const [posts, joined] = await Promise.all([
    db.select().from(companyPost).where(inArray(companyPost.companyNumber, valid)),
    db.select({ number: tradeAccount.companyNumber }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, valid)),
  ])
  const optedOut = new Set(posts.filter(p => p.optedOutAt).map(p => p.companyNumber))
  const joinedSet = new Set(joined.map(j => j.number))

  const cards: Card[] = []
  for (const number of valid) {
    if (optedOut.has(number)) { skipped.push({ number, reason: 'opted-out' }); continue }
    if (joinedSet.has(number)) { skipped.push({ number, reason: 'joined' }); continue }
    const profile = await getProfile(number)
    if (!profile.ok) { skipped.push({ number, reason: profile.reason === 'not-found' ? 'not-found' : 'unavailable' }); continue }
    const p = profile.data
    if (p.company_status !== 'active') { skipped.push({ number, reason: 'not-active' }); continue }
    const address = p.registered_office_address
    if (!address?.postal_code || !address.address_line_1 || p.undeliverable_registered_office_address) { skipped.push({ number, reason: 'no-address' }); continue }
    const name = titleCase(p.company_name).replace(/\bLtd\b\.?/i, 'Ltd').replace(/\bLimited\b/i, 'Limited')
    cards.push({ number, name, address: addressLines(name, address) })
  }
  if (!cards.length) return { pdf: null, printed: [], skipped }

  const pdf = await drawCards(cards, origin)
  const now = new Date()
  await db
    .insert(companyPost)
    .values(cards.map(c => ({ companyNumber: c.number, printedAt: now })))
    .onConflictDoUpdate({ target: companyPost.companyNumber, set: { printedAt: now } })
  // Onto the outreach list as contacted, so a follow-up call can be planned. Companies already on it are left as they are.
  await db
    .insert(tradeOutreach)
    .values(cards.map(c => ({ companyNumber: c.number, name: c.name, status: 'contacted', note: `Postcard printed ${now.toISOString().slice(0, 10)}`, lastContactAt: now })))
    .onConflictDoNothing({ target: tradeOutreach.companyNumber })
  return { pdf, printed: cards.map(c => c.number), skipped }
}

// A4 landscape, cut into four A6 postcards (148 × 105 mm).
const PAGE = { width: 841.89, height: 595.28 }
const CARD = { width: PAGE.width / 2, height: PAGE.height / 2 }
const PAD = 24
const INK = rgb(0x26 / 255, 0x3e / 255, 0x34 / 255)
const MUTED = rgb(0x4e / 255, 0x5b / 255, 0x4c / 255)
const BRAND = rgb(0x24 / 255, 0x4b / 255, 0x3d / 255)
const LINE = rgb(0xdd / 255, 0xe2 / 255, 0xd5 / 255)
const WHITE = rgb(1, 1, 1)

async function drawCards(cards: Card[], origin: string) {
  const doc = await PDFDocument.create()
  doc.setTitle('Hobwell postcards')
  doc.setCreator('Hobwell')
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const host = new URL(origin).host.replace(/^www\./, '')
  for (let i = 0; i < cards.length; i += 4) {
    const page = doc.addPage([PAGE.width, PAGE.height])
    // Cut lines, light enough to vanish if the cut is a millimetre off.
    page.drawLine({ start: { x: CARD.width, y: 0 }, end: { x: CARD.width, y: PAGE.height }, thickness: 0.4, color: LINE })
    page.drawLine({ start: { x: 0, y: CARD.height }, end: { x: PAGE.width, y: CARD.height }, thickness: 0.4, color: LINE })
    cards.slice(i, i + 4).forEach((card, slot) => {
      const x = (slot % 2) * CARD.width
      const y = slot < 2 ? CARD.height : 0
      drawCard(page, card, x, y, { regular, bold, host, origin })
    })
  }
  return doc.save()
}

function text(page: PDFPage, font: PDFFont, value: string, x: number, y: number, size: number, color = INK) {
  page.drawText(printable(font, value), { x, y, size, font, color })
}

function drawCard(page: PDFPage, card: Card, x0: number, y0: number, f: { regular: PDFFont; bold: PDFFont; host: string; origin: string }) {
  const half = CARD.width / 2
  const left = x0 + PAD
  const colWidth = half - PAD - 14
  let y = y0 + CARD.height - PAD - 12

  text(page, f.bold, 'hobwell.', left, y, 13, BRAND)
  y -= 24
  for (const line of wrap(f.bold, 12, 'Your company already has a public check page on Hobwell', colWidth)) {
    text(page, f.bold, line, left, y, 12)
    y -= 15
  }
  y -= 4
  const body = `Homeowners check companies on Hobwell before they pay a deposit. When they look up ${card.name}, they see its Companies House record. Claim the page free to add your trade, ID and insurance, and get local job requests with no lead fees.`
  for (const line of wrap(f.regular, 8.5, body, colWidth)) {
    text(page, f.regular, line, left, y, 8.5, MUTED)
    y -= 11.5
  }

  const qrSize = 72
  const qrY = y0 + PAD + 22
  drawQr(page, `${f.origin}/pc/${card.number}`, left, qrY, qrSize)
  text(page, f.bold, 'Scan to claim it free', left + qrSize + 10, qrY + qrSize - 18, 9)
  text(page, f.regular, 'or visit', left + qrSize + 10, qrY + qrSize - 32, 8, MUTED)
  text(page, f.regular, `${f.host}/pc/${card.number}`, left + qrSize + 10, qrY + qrSize - 43, 8)
  for (const [i, line] of wrap(f.regular, 6.5, `Rather not hear from us? Visit ${f.host}/no-post and we won’t post to you again.`, colWidth).entries()) {
    text(page, f.regular, line, left, y0 + PAD + 6 - i * 8, 6.5, MUTED)
  }

  // Address side: a divider, a stamp box, then the registered office.
  page.drawLine({ start: { x: x0 + half, y: y0 + PAD }, end: { x: x0 + half, y: y0 + CARD.height - PAD }, thickness: 0.6, color: LINE })
  const stamp = { w: 46, h: 54 }
  const stampX = x0 + CARD.width - PAD - stamp.w
  const stampY = y0 + CARD.height - PAD - stamp.h
  page.drawRectangle({ x: stampX, y: stampY, width: stamp.w, height: stamp.h, borderColor: LINE, borderWidth: 0.8, borderDashArray: [3, 2] })
  text(page, f.regular, 'Stamp', stampX + stamp.w / 2 - f.regular.widthOfTextAtSize('Stamp', 7) / 2, stampY + stamp.h / 2 - 3, 7, MUTED)

  const addrX = x0 + half + 14
  const addrWidth = half - PAD - 14
  let ay = y0 + CARD.height / 2 + 14
  for (const line of card.address.flatMap(l => wrap(f.regular, 10, l, addrWidth)).slice(0, 8)) {
    text(page, f.regular, line, addrX, ay, 10)
    ay -= 14
  }
}

function drawQr(page: PDFPage, url: string, x: number, y: number, size: number) {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' })
  const count = qr.modules.size
  const quiet = 2
  const cell = size / (count + quiet * 2)
  page.drawRectangle({ x, y, width: size, height: size, color: WHITE })
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!qr.modules.get(row, col)) continue
      page.drawRectangle({ x: x + (col + quiet) * cell, y: y + size - (row + quiet + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: BRAND })
    }
  }
}
