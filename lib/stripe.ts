import 'server-only'
import Stripe from 'stripe'

/**
 * The live key is used only on the production deployment (hobwell.co.uk), so previews and
 * local testing always stay on Stripe's test keys and can never charge a real card.
 * A live key that isn't actually live (sk_live_ or a restricted rk_live_) is ignored.
 */
function secretKey() {
  const live = process.env.STRIPE_LIVE_SECRET_KEY?.trim()
  if (process.env.VERCEL_ENV === 'production' && live && /^(sk|rk)_live_/.test(live)) return live
  return process.env.STRIPE_SECRET_KEY ?? ''
}

let client: { key: string; stripe: Stripe } | null = null

/** The Stripe client, or null when Stripe isn't configured. Callers must fail closed on null. */
export function stripe() {
  const key = secretKey()
  if (!key) return null
  if (client?.key !== key) client = { key, stripe: new Stripe(key) }
  return client.stripe
}

/** True when the key in use is a test (sandbox) key, so nothing real is charged. */
export const stripeTestMode = () => /^(sk|rk)_test_/.test(secretKey())

/**
 * The signing secret for Stripe's webhook messages. Test and live webhook endpoints have different secrets,
 * so it follows the key in use. Empty when not set, and the webhook then refuses everything.
 */
export function webhookSecret() {
  const secret = stripeTestMode() ? process.env.STRIPE_WEBHOOK_SECRET : process.env.STRIPE_LIVE_WEBHOOK_SECRET
  return secret?.trim().startsWith('whsec_') ? secret.trim() : ''
}
