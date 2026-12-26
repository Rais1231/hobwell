import 'server-only'
import { and, desc, eq, gte, inArray, isNull, lt, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { supportOrder } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { stripe, stripeTestMode } from '@/lib/stripe'
import { endOfWorkingDay, londonDate, workingDaysBetween } from '@/lib/working-days'

// The Google Business Profile setup promise (business.html): set up within 3 working days of Hobwell having the
// customer's details and Google access, or the payment is refunded automatically.
//   1. Staff press "Details received" in admin: the clock starts and the customer is told the exact deadline.
//   2. Staff press "Set up done": the clock stops. Pressed after the deadline, the refund still goes out.
//   3. The daily cron refunds every order past its deadline that isn't done, and reminds staff about any paid
//      order still waiting for "Details received" after 2 working days, so a forgotten button can't stall it.
// Each step only moves forward from the expected state, so double clicks and cron re-runs can't refund twice,
// and the Stripe refund has a fixed idempotency key per order.

const PACKAGE = 'google'
const WORKING_DAYS = 3
const CHASE_AFTER = 2

type Order = typeof supportOrder.$inferSelect

const pounds = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const staffEmails = () => (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
const tag = (order: Order) => (order.livemode ? '' : '[TEST] ')

async function emailStaff(subject: string, text: string) {
  await Promise.all(staffEmails().map(to => sendEmail({ to, subject, text }).catch(() => null)))
}

async function find(ref: unknown) {
  if (typeof ref !== 'string' || !/^HS-[0-9A-F]{12}$/.test(ref)) return null
  const [order] = await db.select().from(supportOrder).where(and(eq(supportOrder.ref, ref), eq(supportOrder.package, PACKAGE))).limit(1)
  return order ?? null
}

/** Staff: paid Google setup orders from the last 120 days, newest first. */
export async function promiseOrders() {
  const since = new Date(Date.now() - 120 * 86_400_000)
  const orders = await db
    .select()
    .from(supportOrder)
    .where(and(eq(supportOrder.package, PACKAGE), inArray(supportOrder.status, ['paid', 'refunding', 'refunded']), gte(supportOrder.createdAt, since)))
    .orderBy(desc(supportOrder.paidAt))
    .limit(60)
  return {
    orders: orders.map(o => ({
      ref: o.ref,
      name: o.name,
      email: o.email,
      about: o.about,
      test: !o.livemode,
      amount: pounds(o.amountPence),
      status: o.status,
      paidAt: o.paidAt,
      detailsReceivedAt: o.detailsReceivedAt,
      dueBy: o.dueBy,
      completedAt: o.completedAt,
      refundedAt: o.refundedAt,
    })),
  }
}

/** Staff: the customer's details and Google access have arrived, so the 3 working days start now. */
export async function markDetailsReceived(ref: unknown) {
  const order = await find(ref)
  if (!order || order.status !== 'paid' || order.detailsReceivedAt || order.completedAt) return false
  const now = new Date()
  const due = await endOfWorkingDay(now, WORKING_DAYS)
  const [updated] = await db
    .update(supportOrder)
    .set({ detailsReceivedAt: now, dueBy: due.endsAt, updatedAt: now })
    .where(and(eq(supportOrder.id, order.id), eq(supportOrder.status, 'paid'), isNull(supportOrder.detailsReceivedAt), isNull(supportOrder.completedAt)))
    .returning()
  if (!updated) return false
  await sendEmail({
    to: order.email,
    subject: `${tag(order)}Your Google listing will be set up by ${longDate(due.date)} (${order.ref})`,
    text: `Hi ${order.name},\n\nThanks, we have everything we need. Your ${WORKING_DAYS} working days start today: your Google Business Profile will be set up and submitted by the end of ${longDate(due.date)}.\n\nIf it isn't, your ${pounds(order.amountPence)} is refunded to your card automatically. You don't need to ask.\n\nOnce we submit it, Google may take a few days to verify the listing. That part is up to Google.\n\nYour reference is ${order.ref}.\n\nHobwell\nhello@hobwell.co.uk`,
  }).catch(() => null)
  return true
}

/** Staff: the listing is set up and submitted. After the deadline, the promise was missed, so it's refunded anyway. */
export async function markDone(ref: unknown) {
  const order = await find(ref)
  if (!order || order.status !== 'paid' || order.completedAt) return false
  const now = new Date()
  const [updated] = await db
    .update(supportOrder)
    .set({ completedAt: now, updatedAt: now })
    .where(and(eq(supportOrder.id, order.id), eq(supportOrder.status, 'paid'), isNull(supportOrder.completedAt)))
    .returning()
  if (!updated) return false
  if (updated.dueBy && now >= updated.dueBy) {
    await refund(updated)
    return true
  }
  await sendEmail({
    to: order.email,
    subject: `${tag(order)}Done: your Google Business Profile is set up (${order.ref})`,
    text: `Hi ${order.name},\n\nYour Google Business Profile has been set up and submitted${updated.dueBy ? ', within the 3 working days we promised' : ''}.\n\nIf Google asks you to verify the listing (often by a code or a short video), follow its steps and it will go live. Your 30-minute WhatsApp walkthrough, with screenshots, shows you how to keep it up to date yourself. If we haven't arranged it yet, we'll be in touch.\n\nYour reference is ${order.ref}.\n\nHobwell\nhello@hobwell.co.uk`,
  }).catch(() => null)
  return true
}

/** Refunds the full payment through Stripe, once, and tells the customer and the team. */
async function refund(order: Order): Promise<'refunded' | 'skipped' | 'failed'> {
  const client = stripe()
  if (!client || !order.paymentIntentId) {
    console.error('[google-promise] cannot refund, Stripe or payment missing', order.ref)
    return 'failed'
  }
  // A test order can't be refunded with the live key, or the other way round. It waits for the matching deployment.
  if (order.livemode === stripeTestMode()) return 'skipped'
  const [claimed] = await db
    .update(supportOrder)
    .set({ status: 'refunding', updatedAt: new Date() })
    .where(and(eq(supportOrder.id, order.id), eq(supportOrder.status, 'paid'), isNull(supportOrder.refundId)))
    .returning()
  if (!claimed) return 'skipped'

  let refundId: string
  try {
    const result = await client.refunds.create(
      { payment_intent: order.paymentIntentId, metadata: { purpose: 'google-promise', orderRef: order.ref } },
      { idempotencyKey: `hobwell-google-promise-refund:${order.ref}` },
    )
    refundId = result.id
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'charge_already_refunded') {
      refundId = 'refunded-in-stripe'
    } else {
      await db.update(supportOrder).set({ status: 'paid', updatedAt: new Date() }).where(and(eq(supportOrder.id, order.id), eq(supportOrder.status, 'refunding')))
      console.error('[google-promise] refund failed', order.ref, error instanceof Error ? error.message : error)
      await emailStaff(`${tag(order)}Refund FAILED: Google setup ${order.ref}`, `The automatic refund for ${order.name} <${order.email}> (${pounds(order.amountPence)}, ${order.ref}) failed in Stripe: ${error instanceof Error ? error.message : 'unknown error'}.\n\nIt will be tried again tomorrow morning. To settle it now, refund it in Stripe; tomorrow's run will then record it.`)
      return 'failed'
    }
  }
  const now = new Date()
  await db.update(supportOrder).set({ status: 'refunded', refundId, refundedAt: now, updatedAt: now }).where(eq(supportOrder.id, order.id))
  const dueDate = order.dueBy ? longDate(londonDate(new Date(order.dueBy.getTime() - 1))) : null
  await sendEmail({
    to: order.email,
    subject: `${tag(order)}We've refunded your ${pounds(order.amountPence)} (${order.ref})`,
    text: `Hi ${order.name},\n\nWe promised your Google Business Profile would be set up within 3 working days${dueDate ? `, by the end of ${dueDate}` : ''}, and we didn't manage it. So, as promised, we've refunded your ${pounds(order.amountPence)} in full to the card you paid with. It usually shows in 5 to 10 working days.\n\nSorry we missed it. If you have any questions, just reply to this email.\n\nYour reference is ${order.ref}.\n\nHobwell\nhello@hobwell.co.uk`,
  }).catch(() => null)
  await emailStaff(`${tag(order)}Refunded automatically: Google setup ${order.ref}`, `${order.name} <${order.email}> was refunded ${pounds(order.amountPence)} because their Google Business Profile wasn't marked "Set up done" by ${dueDate ? `the end of ${dueDate}` : 'the deadline'}.\n\nStripe refund: ${refundId}\nThey've been emailed.`)
  return 'refunded'
}

/** Cron: refunds every order past its deadline that isn't done, and reminds staff about orders still waiting to start. */
export async function runGooglePromise(link: (path: string) => string) {
  const now = new Date()
  // Not done by the deadline, or marked done only after it: both are owed a refund. Including the second keeps
  // retrying a refund that failed (or waited for the other Stripe mode) when "Set up done" was pressed late.
  const late = await db
    .select()
    .from(supportOrder)
    .where(
      and(
        eq(supportOrder.package, PACKAGE),
        eq(supportOrder.status, 'paid'),
        isNull(supportOrder.refundId),
        lt(supportOrder.dueBy, now),
        or(isNull(supportOrder.completedAt), gte(supportOrder.completedAt, supportOrder.dueBy)),
      ),
    )
    .limit(50)
  let refunded = 0
  for (const order of late) if ((await refund(order)) === 'refunded') refunded++

  const waiting = await db
    .select()
    .from(supportOrder)
    .where(and(eq(supportOrder.package, PACKAGE), eq(supportOrder.status, 'paid'), isNull(supportOrder.detailsReceivedAt), isNull(supportOrder.completedAt), isNull(supportOrder.chasedAt)))
    .limit(50)
  let chased = 0
  for (const order of waiting) {
    // Same rule as refunds: a test order is only followed up by a deployment running Stripe in test mode.
    if (order.livemode === stripeTestMode() || !order.paidAt) continue
    const waited = await workingDaysBetween(order.paidAt, now)
    if (waited < CHASE_AFTER) continue
    const [claimed] = await db.update(supportOrder).set({ chasedAt: now, updatedAt: now }).where(and(eq(supportOrder.id, order.id), isNull(supportOrder.chasedAt))).returning()
    if (!claimed) continue
    await emailStaff(
      `${tag(order)}Waiting to start: Google setup ${order.ref}`,
      `${order.name} <${order.email}> paid for Google Business Profile setup on ${longDate(londonDate(order.paidAt))} (${waited} working days ago), and it isn't marked "Details received" yet.\n\nIf you have their business details and Google access, mark it now so their ${WORKING_DAYS} working days start: ${link('/admin#google-admin')}\n\nIf you're still waiting on them, chase them. Their 3 days don't start until you mark it.`,
    )
    chased++
  }
  return { refunded, chased }
}
