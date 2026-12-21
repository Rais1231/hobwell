import type Stripe from 'stripe'
import { siteOrigin } from '@/lib/check/public-report'
import {
  confirmCardSetup,
  confirmFeeAuthentication,
  disputedByStripe,
  liveMode,
  pendingFeeForIntent,
  refundedByStripe,
  settleFromStripe,
} from '@/lib/match-fees'
import { matchBeingChosen, onFeeApproved, onFeeFailed } from '@/lib/matching'
import { stripe, webhookSecret } from '@/lib/stripe'
import { confirmPaid } from '@/lib/support-orders'

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const id = (value: string | { id: string } | null | undefined) => (typeof value === 'string' ? value : value?.id ?? null)

/**
 * Messages from Stripe about payments: delayed payments settling or failing, card saves and bank approvals
 * finished after someone closed the tab, refunds made in the Stripe dashboard, and disputes.
 * Every message must carry Stripe's signature for this endpoint; anything else is refused.
 */
export async function POST(req: Request) {
  const client = stripe()
  const secret = webhookSecret()
  if (!client || !secret) return reply({ error: 'not-configured' }, 503)

  const signature = req.headers.get('stripe-signature')
  if (!signature) return reply({ error: 'unsigned' }, 400)
  const raw = await req.text()
  let event: Stripe.Event
  try {
    event = await client.webhooks.constructEventAsync(raw, signature, secret)
  } catch {
    return reply({ error: 'bad-signature' }, 400)
  }

  // Test messages never touch live data, and live messages never touch test data.
  if (event.livemode !== liveMode()) return reply({ ignored: 'other-mode' })

  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object
        // Business support packages (lib/support-orders.ts). Bank payments can settle later, as async_payment_succeeded.
        if (session.metadata?.purpose === 'support-order') {
          await confirmPaid(session)
          break
        }
        const userId = session.metadata?.userId
        if (!userId) break
        if (session.metadata?.purpose === 'match-fee-card' && session.mode === 'setup') await confirmCardSetup(userId, session.id)
        if (session.metadata?.purpose === 'match-fee-authentication' && session.payment_status === 'paid') {
          const result = await confirmFeeAuthentication(userId, session.id)
          if (result.ok) await onFeeApproved(userId, result.value, link)
        }
        break
      }
      case 'payment_intent.succeeded':
      case 'payment_intent.payment_failed':
      case 'payment_intent.canceled': {
        const intent = event.data.object
        const pending = await pendingFeeForIntent(intent)
        if (!pending) break
        // The customer's choose request is still finishing: let it, and have Stripe send this again shortly.
        if (await matchBeingChosen(pending)) return reply({ error: 'retry-shortly' }, 409)
        const fee = await settleFromStripe(pending, intent)
        if (fee?.status === 'succeeded') await onFeeApproved(fee.userId, fee, link)
        if (fee?.status === 'failed') await onFeeFailed(fee.userId, fee)
        break
      }
      case 'charge.refunded': {
        const charge = event.data.object
        const paymentIntentId = id(charge.payment_intent)
        if (paymentIntentId && charge.refunded) await refundedByStripe(paymentIntentId, charge.refunds?.data[0]?.id ?? null)
        break
      }
      case 'charge.dispute.created': {
        const paymentIntentId = id(event.data.object.payment_intent)
        if (paymentIntentId && (await disputedByStripe(paymentIntentId))) console.error('[stripe] match fee disputed', paymentIntentId)
        break
      }
    }
  } catch (error) {
    // A failure here makes Stripe send the message again later; every step above is safe to repeat.
    console.error('[stripe] webhook failed', event.type, event.id, error instanceof Error ? error.message : '')
    return reply({ error: 'retry' }, 500)
  }
  return reply({ received: true })
}
