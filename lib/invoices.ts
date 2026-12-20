import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { invoice, sharedQuote, tradeAccount } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { invoiceIssuedEmail, invoiceReceiptEmail } from '@/lib/email-templates'

// Free invoices and receipts, for jobs won with a quote link (lib/shared-quotes.ts).
//
// Only for a quote the customer accepted from their own inbox, so the invoice goes to an address that asked to hear
// about this job. Hobwell never handles the money: the invoice says how to pay the business directly, and the
// business marks it paid, which emails the customer a receipt. The invoice page (/i/<id>) stays as the customer's
// record of what was paid, for warranty claims.

const DAY = 86_400_000
const INVOICE_ID = /^[A-Za-z0-9_-]{14}$/
const DUE_DAYS = [0, 7, 14, 30] as const
const PAID_METHODS = ['Bank transfer', 'Card', 'Cash', 'Cheque', 'Other'] as const
const INVOICEABLE = ['accepted', 'done', 'confirmed', 'problem']
const newId = () => randomBytes(10).toString('base64url').slice(0, 14)
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export const isInvoiceId = (value: string) => INVOICE_ID.test(value)
export const paidMethods = PAID_METHODS

type Fail = { ok: false; reason: string }
type Ok<T> = { ok: true; value: T }
const fail = (reason: string): Fail => ({ ok: false, reason })

/** Trims, strips control characters (keeping line breaks for addresses) and caps the length. */
const clean = (value: unknown, max: number, lines = false) =>
  typeof value === 'string'
    ? value
        .replace(lines ? /[\u0000-\u0009\u000B\u000C\u000E-\u001F]/g : /[\u0000-\u001F]/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, max)
    : ''

const money = (value: unknown) => {
  const pounds = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(pounds) ? Math.round(pounds * 100) : NaN
}

/**
 * The money on an invoice. Only a VAT-registered business (one that gave a VAT number) shows VAT: a "plus VAT"
 * price gets 20% added; an "including VAT" price shows the VAT inside it (one sixth). Without a VAT number the
 * business isn't charging VAT, so the price is the total.
 */
export function totals(inv: { amountPence: number; includesVat: boolean; vatNumber: string | null; depositPaidPence: number }) {
  const registered = Boolean(inv.vatNumber)
  const gross = registered && !inv.includesVat ? inv.amountPence + Math.round(inv.amountPence * 0.2) : inv.amountPence
  const vat = !registered ? 0 : inv.includesVat ? Math.round(inv.amountPence / 6) : gross - inv.amountPence
  return { net: gross - vat, vat, gross, deposit: inv.depositPaidPence, due: gross - inv.depositPaidPence }
}

export type InvoiceSummary = { id: string; number: string; status: string; amountPence: number; dueOn: string; paidAt: string | null }

/**
 * The live invoice for each of these quotes, for the dashboard. Fails soft (no invoices) so a problem here can
 * never take down the quote list it's shown in.
 */
export async function invoicesForQuotes(userId: string, quoteIds: string[]): Promise<Map<string, InvoiceSummary>> {
  if (!quoteIds.length) return new Map()
  try {
    const rows = await db
      .select()
      .from(invoice)
      .where(and(eq(invoice.tradeUserId, userId), inArray(invoice.quoteId, quoteIds), ne(invoice.status, 'void')))
    return new Map(rows.map(r => [r.quoteId, { id: r.id, number: r.number, status: r.status, amountPence: r.amountPence, dueOn: r.dueOn, paidAt: r.paidAt?.toISOString() ?? null }]))
  } catch (error) {
    console.warn('[invoices] could not load invoices:', error instanceof Error ? error.message : error)
    return new Map()
  }
}

/** The business details from its last invoice, so the next one is pre-filled. */
export async function lastBusinessDetails(userId: string) {
  try {
    const [last] = await db
      .select({ businessAddress: invoice.businessAddress, vatNumber: invoice.vatNumber, paymentDetails: invoice.paymentDetails })
      .from(invoice)
      .where(eq(invoice.tradeUserId, userId))
      .orderBy(desc(invoice.createdAt))
      .limit(1)
    return last ?? null
  } catch {
    return null
  }
}

export async function createInvoice(userId: string, body: Record<string, unknown>, link: (path: string) => string): Promise<Ok<{ id: string }> | Fail> {
  const quoteId = typeof body.quoteId === 'string' ? body.quoteId : ''
  const [quote] = await db.select().from(sharedQuote).where(and(eq(sharedQuote.id, quoteId), eq(sharedQuote.tradeUserId, userId))).limit(1)
  if (!quote) return fail('not-found')
  if (!INVOICEABLE.includes(quote.status) || !quote.customerEmail) return fail('not-accepted')
  const [account] = await db.select({ businessName: tradeAccount.businessName }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return fail('not-a-trade-account')

  const businessAddress = clean(body.businessAddress, 300, true)
  const customerName = clean(body.customerName, 100)
  const customerAddress = clean(body.customerAddress, 300, true)
  const paymentDetails = clean(body.paymentDetails, 500, true)
  const vatRaw = clean(body.vatNumber, 20).toUpperCase().replace(/\s+/g, '')
  const amountPence = body.amount === undefined || body.amount === '' ? quote.pricePence : money(body.amount)
  const depositPaidPence = body.deposit === undefined || body.deposit === '' ? 0 : money(body.deposit)
  const dueDays = Number(body.dueDays)

  if (businessAddress.length < 5) return fail('bad-business-address')
  if (vatRaw && !/^(GB)?(\d{9}|\d{12})$/.test(vatRaw)) return fail('bad-vat-number')
  if (!Number.isInteger(amountPence) || amountPence < 100 || amountPence > 10_000_000) return fail('bad-amount')
  if (!(DUE_DAYS as readonly number[]).includes(dueDays)) return fail('bad-due-days')
  const vatNumber = vatRaw ? (vatRaw.startsWith('GB') ? vatRaw : `GB${vatRaw}`) : null
  const { gross } = totals({ amountPence, includesVat: quote.includesVat, vatNumber, depositPaidPence: 0 })
  if (!Number.isInteger(depositPaidPence) || depositPaidPence < 0 || depositPaidPence >= gross) return fail('bad-deposit')

  const today = new Date()
  // Numbers run in order per business, counting cancelled ones so no number is ever reused. Two invoices created at
  // the same moment can pick the same number; the unique index rejects one and it retries with the next.
  for (let attempt = 0; attempt < 3; attempt++) {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(invoice).where(eq(invoice.tradeUserId, userId))
    const number = `INV-${String(count + 1 + attempt).padStart(4, '0')}`
    try {
      const [created] = await db
        .insert(invoice)
        .values({
          id: newId(),
          tradeUserId: userId,
          quoteId: quote.id,
          number,
          businessName: account.businessName,
          businessAddress,
          vatNumber,
          customerName,
          customerAddress,
          customerEmail: quote.customerEmail,
          title: quote.title,
          details: quote.details,
          amountPence,
          includesVat: quote.includesVat,
          depositPaidPence,
          issuedOn: isoDay(today),
          dueOn: isoDay(new Date(today.getTime() + dueDays * DAY)),
          paymentDetails,
        })
        .returning()
      await sendEmail({
        to: created.customerEmail,
        ...invoiceIssuedEmail({ businessName: created.businessName, number: created.number, title: created.title, duePence: totals(created).due, dueOn: created.dueOn }, link(`/i/${created.id}`), link),
      })
      return { ok: true, value: { id: created.id } }
    } catch (error) {
      const constraint = (error as { constraint?: string; cause?: { constraint?: string } })?.constraint ?? (error as { cause?: { constraint?: string } })?.cause?.constraint
      if (constraint === 'invoice_live_quote_key') return fail('already-invoiced')
      if (constraint !== 'invoice_trade_number_key') throw error
    }
  }
  return fail('try-again')
}

/** Mark paid (emails the customer a receipt) or cancel. Only the business's own invoices, only while issued. */
export async function updateInvoice(userId: string, id: string, body: Record<string, unknown>, link: (path: string) => string): Promise<Ok<true> | Fail> {
  if (!isInvoiceId(id)) return fail('not-found')
  const mine = and(eq(invoice.id, id), eq(invoice.tradeUserId, userId), eq(invoice.status, 'issued'))

  if (body.action === 'paid') {
    const method = (PAID_METHODS as readonly string[]).includes(String(body.method)) ? String(body.method) : null
    if (!method) return fail('bad-method')
    const [paid] = await db.update(invoice).set({ status: 'paid', paidAt: new Date(), paidMethod: method, updatedAt: new Date() }).where(mine).returning()
    if (!paid) return fail('not-allowed')
    await sendEmail({
      to: paid.customerEmail,
      ...invoiceReceiptEmail({ businessName: paid.businessName, number: paid.number, title: paid.title, amountPence: totals(paid).gross, method }, link(`/i/${paid.id}`), link),
    })
    return { ok: true, value: true }
  }

  if (body.action === 'void') {
    const [voided] = await db.update(invoice).set({ status: 'void', updatedAt: new Date() }).where(mine).returning({ id: invoice.id })
    return voided ? { ok: true, value: true } : fail('not-allowed')
  }

  return fail('bad-action')
}

export type InvoiceView = NonNullable<Awaited<ReturnType<typeof invoiceView>>>

/** Everything the invoice page shows. Never the customer's email or the business's contact details. */
export async function invoiceView(id: string) {
  if (!isInvoiceId(id)) return null
  const [row] = await db.select().from(invoice).where(eq(invoice.id, id)).limit(1)
  if (!row) return null
  return {
    id: row.id,
    quoteId: row.quoteId,
    number: row.number,
    businessName: row.businessName,
    businessAddress: row.businessAddress,
    vatNumber: row.vatNumber,
    customerName: row.customerName,
    customerAddress: row.customerAddress,
    title: row.title,
    details: row.details,
    amountPence: row.amountPence,
    includesVat: row.includesVat,
    depositPaidPence: row.depositPaidPence,
    issuedOn: row.issuedOn,
    dueOn: row.dueOn,
    paymentDetails: row.paymentDetails,
    status: row.status,
    paidOn: row.paidAt ? isoDay(row.paidAt) : null,
    paidMethod: row.paidMethod,
  }
}
