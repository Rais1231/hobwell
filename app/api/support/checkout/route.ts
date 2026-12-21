import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { planOrder, startCheckout } from '@/lib/support-orders'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Starts card payment for a business support package from the business page. Returns Stripe's Checkout URL. */
export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await isBot()) return botResponse()
  if (await limited(`support-checkout:${clientIp(req)}`, 8)) return json({ error: 'rate-limited' }, 429)
  const parsed = (await req.json().catch(() => null)) as unknown
  const plan = planOrder(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null)
  if (!plan) return json({ error: 'bad-request' }, 400)
  try {
    const result = await startCheckout(plan, siteOrigin(req))
    return result.ok ? json({ url: result.value }) : json({ error: result.reason }, 503)
  } catch (error) {
    console.error('[support] checkout failed', error instanceof Error ? error.message : '')
    return json({ error: 'checkout-failed' }, 502)
  }
}
