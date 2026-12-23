import 'server-only'
import { and, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import Stripe from 'stripe'
import { db } from '@/lib/db'
import { matchFee, tradeBilling, user } from '@/lib/db/schema'
import { applyCredit, awardPassOnCredit, reverseCreditsFor } from '@/lib/fee-credits'
import { applyFoundingOffer } from '@/lib/founding'
import { stripe, stripeTestMode } from '@/lib/stripe'

// The single source of truth for match fee prices. The business and brief pages show the same bands.
export const MATCH_FEE_BANDS = {
  small: { label: 'Small job', upToPounds: 300, pence: 900 },
  standard: { label: 'Standard job', upToPounds: 1500, pence: 2500 },
  large: { label: 'Large job', upToPounds: 5000, pence: 4900 },
  major: { label: 'Major job', upToPounds: Infinity, pence: 9500 },
} as const
export type Band = keyof typeof MATCH_FEE_BANDS
export const isBand = (value: unknown): value is Band => typeof value === 'string' && value in MATCH_FEE_BANDS

/** The band for an estimated job total in pounds. */
export function bandForJobTotal(pounds: number): Band {
  const found = (Object.keys(MATCH_FEE_BANDS) as Band[]).find(band => pounds < MATCH_FEE_BANDS[band].upToPounds)
  return found ?? 'major'
}

export type Fee = typeof matchFee.$inferSelect
type Result<T> = { ok: true; value: T } | { ok: false; reason: string; message?: string }
const fail = (reason: string, message?: string) => ({ ok: false as const, reason, message })

const STALE_MS = 2 * 60_000

/** True when the site is charging real money (live Stripe keys). */
export const liveMode = () => !stripeTestMode()

/**
 * A person's Stripe customer and card, but only if they were saved in the mode the site is running in.
 * Cards saved with test keys can't be charged with live keys, so after switching they count as no card.
 */
export async function getBilling(userId: string) {
  const [row] = await db.select().from(tradeBilling).where(eq(tradeBilling.userId, userId)).limit(1)
  return row && row.livemode === liveMode() ? row : null
}

async function ensureCustomer(client: Stripe, userId: string) {
  const existing = await getBilling(userId)
  if (existing) return existing
  const [person] = await db.select({ email: user.email, name: user.name }).from(user).where(eq(user.id, userId)).limit(1)
  // The same key for the same person and mode, so a retried request can't create a second customer.
  const customer = await client.customers.create(
    { email: person?.email, name: person?.name, metadata: { userId } },
    { idempotencyKey: `hobwell-customer:${userId}:${liveMode() ? 'live' : 'test'}` },
  )
  // Replaces a customer left over from the other mode, along with its card.
  const fresh = { stripeCustomerId: customer.id, livemode: customer.livemode, paymentMethodId: null, cardBrand: null, cardLast4: null, cardExp: null, updatedAt: new Date() }
  await db.insert(tradeBilling).values({ userId, ...fresh }).onConflictDoUpdate({ target: tradeBilling.userId, set: fresh, setWhere: sql`${tradeBilling.livemode} <> ${customer.livemode}` })
  return (await getBilling(userId))!
}

/** Starts Stripe's hosted page for saving a card. Returns the page address. */
export async function startCardSetup(userId: string, origin: string): Promise<Result<string>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const billing = await ensureCustomer(client, userId)
  const session = await client.checkout.sessions.create({
    mode: 'setup',
    currency: 'gbp',
    customer: billing.stripeCustomerId,
    client_reference_id: userId,
    metadata: { userId, purpose: 'match-fee-card' },
    success_url: `${origin}/trade?card=saved&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/trade?card=cancelled`,
  })
  return session.url ? { ok: true, value: session.url } : fail('no-url')
}

/** Checks with Stripe that the card was really saved for this person, then makes it their match fee card. */
export async function confirmCardSetup(userId: string, sessionId: string): Promise<Result<typeof tradeBilling.$inferSelect>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const billing = await getBilling(userId)
  if (!billing) return fail('no-customer')

  const session = await client.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent.payment_method'] })
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id
  const intent = session.setup_intent && typeof session.setup_intent !== 'string' ? session.setup_intent : null
  if (session.mode !== 'setup' || customerId !== billing.stripeCustomerId || session.status !== 'complete' || intent?.status !== 'succeeded') {
    return fail('not-confirmed')
  }
  const method = intent.payment_method && typeof intent.payment_method !== 'string' ? intent.payment_method : null
  if (!method) return fail('no-card')

  await client.customers.update(billing.stripeCustomerId, { invoice_settings: { default_payment_method: method.id } })
  const [saved] = await db
    .update(tradeBilling)
    .set({
      paymentMethodId: method.id,
      cardBrand: method.card?.brand ?? method.type,
      cardLast4: method.card?.last4 ?? null,
      cardExp: method.card ? `${String(method.card.exp_month).padStart(2, '0')}/${String(method.card.exp_year).slice(-2)}` : null,
      livemode: session.livemode,
      updatedAt: new Date(),
    })
    .where(eq(tradeBilling.userId, userId))
    .returning()
  return { ok: true, value: saved }
}

// What the tradesperson sees. Stripe's own messages are technical and can include request IDs.
function friendlyMessage(status: string, intent: Stripe.PaymentIntent) {
  if (status === 'needs_authentication') return 'Your bank asked you to approve this payment.'
  if (status !== 'failed') return null
  const reason = intent.last_payment_error?.decline_code ?? intent.last_payment_error?.code
  if (reason === 'insufficient_funds') return 'Your card was declined for insufficient funds. Try again or add a different card.'
  if (reason === 'expired_card') return 'Your card has expired. Add a new card to keep being matched.'
  return 'Your card was declined. Add a different card to keep being matched.'
}

async function settle(fee: Fee, intent: Stripe.PaymentIntent, stripeMessage?: string) {
  const status =
    intent.status === 'succeeded' ? 'succeeded'
    : intent.status === 'processing' ? 'processing'
    : intent.status === 'requires_action' || intent.last_payment_error?.code === 'authentication_required' ? 'needs_authentication'
    : 'failed'
  if (stripeMessage && status === 'failed') console.error('[match-fee] charge failed', fee.id, stripeMessage)
  const [updated] = await db
    .update(matchFee)
    .set({
      status,
      paymentIntentId: intent.id,
      failureMessage: friendlyMessage(status, intent),
      chargedAt: status === 'succeeded' ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(matchFee.id, fee.id))
    .returning()
  if (updated?.status === 'succeeded') await awardPassOnCredit(updated)
  return updated
}

/**
 * Charges the match fee for one match to the tradesperson's saved card. Safe to call again for the same match:
 * a match is charged at most once, and a retry of the same attempt reuses Stripe's idempotency key.
 */
export async function chargeMatchFee(input: { matchRef: string; userId: string; band: Band }): Promise<Result<Fee>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const billing = await getBilling(input.userId)
  if (!billing?.paymentMethodId) return fail('no-card')
  const amount = MATCH_FEE_BANDS[input.band].pence

  await db
    .insert(matchFee)
    .values({ matchRef: input.matchRef, userId: input.userId, band: input.band, amountPence: amount, livemode: !stripeTestMode() })
    .onConflictDoNothing()
  const [existing] = await db.select().from(matchFee).where(eq(matchFee.matchRef, input.matchRef)).limit(1)
  if (!existing || existing.userId !== input.userId) return fail('conflict')
  if (!['pending', 'failed', 'charging'].includes(existing.status)) return { ok: true, value: existing }

  // Only one request at a time can take a fee forward. A charge left mid-way by a crash is picked up again after a while.
  const [fee] = await db
    .update(matchFee)
    .set({ status: 'charging', attempt: existing.status === 'failed' ? existing.attempt + 1 : existing.attempt, updatedAt: new Date() })
    .where(
      and(
        eq(matchFee.id, existing.id),
        or(inArray(matchFee.status, ['pending', 'failed']), and(eq(matchFee.status, 'charging'), lt(matchFee.updatedAt, new Date(Date.now() - STALE_MS)))),
      ),
    )
    .returning()
  if (!fee) return { ok: true, value: existing }

  // The founding trades offer, then pass-on credit, come off first, while this request holds the fee. Only ever on a
  // fee's first charge attempt, so a retry (or a crashed charge picked up later) reuses exactly the same amount and
  // Stripe idempotency key and can never become a second payment. Fully covered: nothing to charge the card.
  const priced = existing.status === 'pending' ? await applyCredit(await applyFoundingOffer(fee, billing.paymentMethodId)) : fee
  if (priced.amountPence <= 0) {
    const [paid] = await db
      .update(matchFee)
      .set({ status: 'succeeded', failureMessage: null, chargedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(matchFee.id, priced.id), eq(matchFee.status, 'charging')))
      .returning()
    return { ok: true, value: paid ?? priced }
  }

  try {
    const intent = await client.paymentIntents.create(
      {
        amount: priced.amountPence,
        currency: 'gbp',
        customer: billing.stripeCustomerId,
        payment_method: billing.paymentMethodId,
        off_session: true,
        confirm: true,
        description: `Hobwell match fee: ${MATCH_FEE_BANDS[input.band].label}`,
        metadata: { feeId: String(fee.id), matchRef: fee.matchRef, userId: input.userId },
      },
      { idempotencyKey: `hobwell-match-fee:${fee.id}:${fee.attempt}` },
    )
    return { ok: true, value: await settle(priced, intent) }
  } catch (error) {
    const raw = error instanceof Stripe.errors.StripeError ? (error.raw as { payment_intent?: Stripe.PaymentIntent } | undefined) : undefined
    if (raw?.payment_intent) return { ok: true, value: await settle(priced, raw.payment_intent, (error as Error).message) }
    if (error instanceof Stripe.errors.StripeInvalidRequestError) {
      const [failed] = await db.update(matchFee).set({ status: 'failed', failureMessage: error.message, updatedAt: new Date() }).where(eq(matchFee.id, fee.id)).returning()
      return { ok: true, value: failed }
    }
    // Unknown outcome (for example a network error): leave it as "charging" so a later retry with the same key reconciles it.
    return fail('uncertain', 'We couldn’t confirm the payment just now. It will be checked again shortly.')
  }
}

/** Starts Stripe's hosted page so the tradesperson can approve a fee their bank wanted to check. */
export async function startFeeAuthentication(userId: string, feeId: number, origin: string): Promise<Result<string>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const [fee] = await db.select().from(matchFee).where(and(eq(matchFee.id, feeId), eq(matchFee.userId, userId))).limit(1)
  if (!fee || fee.status !== 'needs_authentication') return fail('not-needed')
  const billing = await getBilling(userId)
  if (!billing) return fail('no-customer')
  const session = await client.checkout.sessions.create({
    mode: 'payment',
    customer: billing.stripeCustomerId,
    line_items: [{ quantity: 1, price_data: { currency: 'gbp', unit_amount: fee.amountPence, product_data: { name: `Hobwell match fee: ${MATCH_FEE_BANDS[fee.band as Band]?.label ?? 'Match'}` } } }],
    payment_intent_data: { setup_future_usage: 'off_session', metadata: { feeId: String(fee.id), matchRef: fee.matchRef, userId } },
    metadata: { feeId: String(fee.id), userId, purpose: 'match-fee-authentication' },
    success_url: `${origin}/trade?fee=paid&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/trade?fee=cancelled`,
  })
  return session.url ? { ok: true, value: session.url } : fail('no-url')
}

/** Checks with Stripe that an approved fee was really paid in full, then marks it paid. */
export async function confirmFeeAuthentication(userId: string, sessionId: string): Promise<Result<Fee>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const session = await client.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] })
  const feeId = Number(session.metadata?.feeId)
  if (session.metadata?.userId !== userId || !Number.isInteger(feeId)) return fail('not-confirmed')
  const [fee] = await db.select().from(matchFee).where(and(eq(matchFee.id, feeId), eq(matchFee.userId, userId))).limit(1)
  const intent = session.payment_intent && typeof session.payment_intent !== 'string' ? session.payment_intent : null
  if (!fee || !intent || session.mode !== 'payment' || session.payment_status !== 'paid' || intent.status !== 'succeeded') return fail('not-confirmed')
  if (session.amount_total !== fee.amountPence || session.currency !== fee.currency || session.livemode !== fee.livemode) return fail('mismatch')
  if (fee.paymentIntentId === intent.id) return { ok: true, value: fee }

  const [updated] = await db
    .update(matchFee)
    .set({ status: 'succeeded', paymentIntentId: intent.id, failureMessage: null, chargedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(matchFee.id, fee.id), eq(matchFee.status, 'needs_authentication')))
    .returning()
  if (updated) {
    await awardPassOnCredit(updated)
    return { ok: true, value: updated }
  }

  // The webhook and the trade's return to the dashboard both confirm the same payment, often at the same moment.
  // If the other one just settled the fee with this payment, it isn't a duplicate: there's nothing to refund.
  const [current] = await db.select().from(matchFee).where(eq(matchFee.id, fee.id)).limit(1)
  if (current?.paymentIntentId === intent.id) return { ok: true, value: current }

  // The fee was already settled by a different payment, so this one is a duplicate: give it straight back.
  await client.refunds.create({ payment_intent: intent.id, reason: 'duplicate' }, { idempotencyKey: `hobwell-duplicate-refund:${intent.id}` })
  const [after] = await db.select().from(matchFee).where(eq(matchFee.id, fee.id)).limit(1)
  return { ok: true, value: after }
}

/** Refunds a paid match fee in full, for example when the customer doesn't reply within 7 days. */
export async function refundMatchFee(userId: string, feeId: number): Promise<Result<Fee>> {
  const client = stripe()
  if (!client) return fail('not-configured')
  const [fee] = await db
    .update(matchFee)
    .set({ status: 'refunding', updatedAt: new Date() })
    .where(and(eq(matchFee.id, feeId), eq(matchFee.userId, userId), eq(matchFee.status, 'succeeded')))
    .returning()
  if (!fee) return fail('not-refundable')
  if (!fee.paymentIntentId) {
    // A founding free job: marking it refunded hands the free job back (lib/founding.ts), with nothing to send.
    if (fee.founding) {
      const [updated] = await db.update(matchFee).set({ status: 'refunded', refundedAt: new Date(), updatedAt: new Date() }).where(eq(matchFee.id, fee.id)).returning()
      return { ok: true, value: updated }
    }
    // Paid entirely with pass-on credit: the refund gives the credit back, with nothing to send to the card.
    if (fee.creditPence <= 0) {
      await db.update(matchFee).set({ status: 'succeeded', updatedAt: new Date() }).where(eq(matchFee.id, fee.id))
      return fail('not-refundable')
    }
    const [updated] = await db.update(matchFee).set({ status: 'refunded', refundedAt: new Date(), updatedAt: new Date() }).where(eq(matchFee.id, fee.id)).returning()
    await reverseCreditsFor(updated)
    return { ok: true, value: updated }
  }
  try {
    const refund = await client.refunds.create({ payment_intent: fee.paymentIntentId }, { idempotencyKey: `hobwell-match-fee-refund:${fee.id}` })
    const [updated] = await db
      .update(matchFee)
      .set({ status: 'refunded', refundId: refund.id, refundedAt: new Date(), updatedAt: new Date() })
      .where(eq(matchFee.id, fee.id))
      .returning()
    await reverseCreditsFor(updated)
    return { ok: true, value: updated }
  } catch (error) {
    await db.update(matchFee).set({ status: 'succeeded', updatedAt: new Date() }).where(eq(matchFee.id, fee.id))
    return fail('refund-failed', (error as Error).message)
  }
}

/**
 * The fee a Stripe webhook message is about, if the payment has now ended and the fee is still unsettled here:
 * either waiting on the bank ("processing"), or left mid-charge ("charging") because Hobwell never heard Stripe's
 * answer, for example after a network error. Settled or refunded fees are never touched again.
 */
export async function pendingFeeForIntent(intent: Stripe.PaymentIntent) {
  if (intent.status !== 'succeeded' && intent.status !== 'canceled' && intent.status !== 'requires_payment_method') return null
  const [processing] = await db
    .select()
    .from(matchFee)
    .where(and(eq(matchFee.paymentIntentId, intent.id), eq(matchFee.status, 'processing')))
    .limit(1)
  const feeId = Number(intent.metadata?.feeId)
  const [unanswered] = processing || !Number.isInteger(feeId)
    ? []
    : await db
        .select()
        .from(matchFee)
        .where(and(eq(matchFee.id, feeId), eq(matchFee.status, 'charging'), isNull(matchFee.paymentIntentId)))
        .limit(1)
  const fee = processing ?? unanswered
  if (!fee || fee.livemode !== intent.livemode || intent.amount !== fee.amountPence || intent.currency !== fee.currency) return null
  if (!processing && (intent.metadata?.matchRef !== fee.matchRef || intent.metadata?.userId !== fee.userId)) return null
  return fee
}

/** Records how an unsettled fee ended, as Stripe reported it. Only applies while it is still unsettled. */
export async function settleFromStripe(fee: Fee, intent: Stripe.PaymentIntent) {
  const [current] = await db.select({ status: matchFee.status, paymentIntentId: matchFee.paymentIntentId }).from(matchFee).where(eq(matchFee.id, fee.id)).limit(1)
  const unsettled = current?.status === 'processing' || (current?.status === 'charging' && !current.paymentIntentId)
  return unsettled ? settle(fee, intent) : null
}

/** A refund made outside the site (for example in the Stripe dashboard) shows on the fee too. */
export async function refundedByStripe(paymentIntentId: string, refundId: string | null) {
  const [updated] = await db
    .update(matchFee)
    .set({ status: 'refunded', refundId, refundedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(matchFee.paymentIntentId, paymentIntentId), inArray(matchFee.status, ['succeeded', 'refunding', 'disputed'])))
    .returning()
  if (updated) await reverseCreditsFor(updated)
  return updated ?? null
}

/** The card holder disputed a match fee with their bank. Flagged for the Hobwell team; never refunded automatically. */
export async function disputedByStripe(paymentIntentId: string) {
  const [updated] = await db
    .update(matchFee)
    .set({ status: 'disputed', updatedAt: new Date() })
    .where(and(eq(matchFee.paymentIntentId, paymentIntentId), eq(matchFee.status, 'succeeded')))
    .returning()
  return updated ?? null
}

/** A person's recent match fees, newest first. Fees still being processed by the bank are re-checked with Stripe. */
export async function listFees(userId: string) {
  const fees = await db.select().from(matchFee).where(eq(matchFee.userId, userId)).orderBy(desc(matchFee.createdAt)).limit(20)
  const client = stripe()
  if (!client) return fees
  return Promise.all(
    fees.map(async fee => {
      if (fee.status !== 'processing' || !fee.paymentIntentId) return fee
      const intent = await client.paymentIntents.retrieve(fee.paymentIntentId)
      return intent.status === 'processing' ? fee : settle(fee, intent)
    }),
  )
}
