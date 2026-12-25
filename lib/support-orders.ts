import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, eq, ne } from 'drizzle-orm'
import type Stripe from 'stripe'
import { db } from '@/lib/db'
import { supportOrder } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { stripe, stripeTestMode } from '@/lib/stripe'

// Business support packages paid by card (business.html, "Grow with Hobwell"). Prices live only here: the
// browser chooses a package, never a price. Admin support is monthly and scoped per business, so it stays a
// request by email rather than a fixed checkout.

export const SUPPORT_PACKAGES = {
  call: { name: 'Sounding board on WhatsApp', pence: 7_500, summary: 'A 60-minute WhatsApp text conversation, with a written summary of next steps' },
  start: { name: 'Start your business pack', pence: 24_900, summary: 'Guidance through HMRC or Companies House registration, checklists, templates and a 30-minute WhatsApp follow-up' },
  growth: { name: 'Growth plan', pence: 39_500, summary: 'A review of pricing, quotes and how customers find you, a 90-day plan and two WhatsApp follow-ups' },
  google: { name: 'Google Business Profile setup', pence: 14_900, summary: 'Your Google listing set up or fixed: details, services, photos, a review link and a 30-minute WhatsApp walkthrough. Set up within 3 working days of receiving your details and Google access, or your £149 refunded automatically' },
} as const

export type SupportPackage = keyof typeof SUPPORT_PACKAGES
type Result<T> = { ok: true; value: T } | { ok: false; reason: string }

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '')

/** Validates a booking from the form. Only these fields are read; anything else in the request is ignored. */
export function planOrder(body: Record<string, unknown> | null) {
  if (!body) return null
  const pkg = typeof body.package === 'string' && Object.hasOwn(SUPPORT_PACKAGES, body.package) ? (body.package as SupportPackage) : null
  const name = clean(body.name, 80)
  const email = clean(body.email, 160).toLowerCase()
  const about = clean(body.about, 1500)
  if (!pkg || name.length < 2 || !EMAIL.test(email) || about.length < 10) return null
  return { pkg, name, email, about, startNow: body.startNow === true }
}

/** Saves the order, then opens a Stripe Checkout for exactly that order. Returns the URL to send the buyer to. */
export async function startCheckout(plan: NonNullable<ReturnType<typeof planOrder>>, origin: string): Promise<Result<string>> {
  const client = stripe()
  if (!client) return { ok: false, reason: 'not-configured' }
  const item = SUPPORT_PACKAGES[plan.pkg]
  const ref = `HS-${randomBytes(6).toString('hex').toUpperCase()}`
  const [order] = await db
    .insert(supportOrder)
    .values({ ref, package: plan.pkg, amountPence: item.pence, name: plan.name, email: plan.email, about: plan.about, startNow: plan.startNow, livemode: !stripeTestMode() })
    .returning()

  const metadata = { purpose: 'support-order', orderRef: ref }
  const session = await client.checkout.sessions.create(
    {
      mode: 'payment',
      customer_email: order.email,
      client_reference_id: ref,
      line_items: [{ quantity: 1, price_data: { currency: 'gbp', unit_amount: order.amountPence, product_data: { name: item.name, description: item.summary } } }],
      payment_intent_data: { metadata, description: `Hobwell business support: ${item.name} (${ref})` },
      metadata,
      // Always charged in pounds, so the amount Stripe confirms is exactly the order's price.
      adaptive_pricing: { enabled: false },
      success_url: `${origin}/business?paid=${ref}#forms`,
      cancel_url: `${origin}/business?cancelled=1#forms`,
    },
    // One Checkout per order, even if this request is retried.
    { idempotencyKey: `hobwell-support:${ref}` },
  )
  await db.update(supportOrder).set({ checkoutSessionId: session.id, updatedAt: new Date() }).where(eq(supportOrder.id, order.id))
  return session.url ? { ok: true, value: session.url } : { ok: false, reason: 'no-url' }
}

/**
 * From Stripe's webhook: marks the order paid once Stripe says the money was collected, for the exact amount,
 * currency and mode it was created with, then emails the buyer and the team. Safe to receive more than once:
 * only the first message that changes the order sends the emails.
 */
export async function confirmPaid(session: Stripe.Checkout.Session) {
  const ref = session.metadata?.orderRef
  if (!ref || session.payment_status !== 'paid') return false
  const [order] = await db.select().from(supportOrder).where(eq(supportOrder.ref, ref)).limit(1)
  if (!order) return false
  const matches = session.id === order.checkoutSessionId && session.amount_total === order.amountPence && session.currency === order.currency && session.livemode === order.livemode
  if (!matches) {
    console.error('[support] checkout does not match its order', ref, session.id)
    return false
  }
  const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null)
  const updated = await db
    .update(supportOrder)
    .set({ status: 'paid', paymentIntentId, paidAt: new Date(), updatedAt: new Date() })
    .where(and(eq(supportOrder.id, order.id), ne(supportOrder.status, 'paid')))
    .returning()
  if (!updated.length) return true

  const item = SUPPORT_PACKAGES[order.package as SupportPackage]
  const price = `£${(order.amountPence / 100).toFixed(2)}`
  await sendEmail({
    to: order.email,
    subject: `Booked: ${item?.name ?? 'Business support'} (${ref})`,
    text: `Hi ${order.name},\n\nThanks, your payment of ${price} for ${item?.name ?? 'business support'} has gone through. Your reference is ${ref}.\n\nWe work with you on WhatsApp, by text, so everything is written down. Please reply to this email with the WhatsApp number you'd like us to message and a few times that suit you. We'll confirm within one working day${order.startNow ? ', and we can start straight away as you asked' : ''}.\n\n${order.package === 'google' ? `For your Google listing we'll also need your business details (name, address or areas covered, phone, opening hours, services and a few photos) and access to your Google account. Your 3 working days start as soon as we have them, and we'll email you the exact date. If it isn't set up by then, your ${price} is refunded automatically.\n\n` : ''}If you're buying as an individual, you can cancel within 14 days of booking: reply to this email. If we've already started at your request, you pay only for work already done.\n\nHobwell\nhello@hobwell.co.uk`,
  })
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  await Promise.all(
    staff.map(to =>
      sendEmail({
        to,
        subject: `${order.livemode ? '' : '[TEST] '}New paid booking: ${item?.name ?? order.package} ${price} (${ref})`,
        text: `${order.name} <${order.email}> paid ${price} for ${item?.name ?? order.package}.\nStart now (waives the 14-day wait): ${order.startNow ? 'yes' : 'no'}\n\nWhat they want help with:\n${order.about}\n\nReply within one working day.`,
      }),
    ),
  )
  return true
}
