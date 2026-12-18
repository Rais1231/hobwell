import 'server-only'
import Stripe from 'stripe'

let client: Stripe | null = null

/** The Stripe client, or null when Stripe isn't configured. Callers must fail closed on null. */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  return (client ??= new Stripe(key))
}

/** True when the configured key is a test (sandbox) key, so nothing real is charged. */
export const stripeTestMode = () => (process.env.STRIPE_SECRET_KEY ?? '').startsWith('sk_test_')
