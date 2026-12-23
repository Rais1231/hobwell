import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import Stripe from 'stripe'
import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { foundingStatus } from '@/lib/founding'
import {
  MATCH_FEE_BANDS,
  type Band,
  type Fee,
  chargeMatchFee,
  confirmCardSetup,
  confirmFeeAuthentication,
  getBilling,
  isBand,
  listFees,
  refundMatchFee,
  startCardSetup,
  startFeeAuthentication,
} from '@/lib/match-fees'
import { onFeeApproved } from '@/lib/matching'
import { limited } from '@/lib/rate-limit'
import { stripe, stripeTestMode } from '@/lib/stripe'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

const feeView = (fee: Fee) => ({
  id: fee.id,
  band: fee.band,
  label: MATCH_FEE_BANDS[fee.band as Band]?.label ?? 'Match',
  amountPence: fee.amountPence,
  creditPence: fee.creditPence,
  founding: fee.founding,
  waivedPence: fee.founding ? (MATCH_FEE_BANDS[fee.band as Band]?.pence ?? 0) : 0,
  status: fee.status,
  message: fee.failureMessage,
  test: !fee.livemode,
  createdAt: fee.createdAt.toISOString(),
})

async function tradeUser(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return { error: json({ error: 'not-a-trade-account' }, 403) }
  return { userId }
}

async function state(userId: string) {
  const [billing, fees, founding] = await Promise.all([getBilling(userId), listFees(userId), foundingStatus(userId, !stripeTestMode())])
  return {
    configured: Boolean(stripe()),
    testMode: stripeTestMode(),
    founding,
    card: billing?.paymentMethodId ? { brand: billing.cardBrand, last4: billing.cardLast4, exp: billing.cardExp } : null,
    fees: fees.map(feeView),
    bands: Object.entries(MATCH_FEE_BANDS).map(([id, band]) => ({ id, label: band.label, amountPence: band.pence })),
  }
}

export async function GET(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  return json(await state(who.userId))
}

const sessionIdOk = (value: unknown): value is string => typeof value === 'string' && /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(value)

export async function POST(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  const { userId } = who
  if (await limited(`billing:${userId}`, 30)) return json({ error: 'rate-limited' }, 429)
  if (!stripe()) return json({ error: 'not-configured' }, 503)

  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  try {
    return await handle(userId, body, siteOrigin(req))
  } catch (error) {
    // Unknown or someone else's Stripe objects, and Stripe outages, end here rather than as a crash.
    if (error instanceof Stripe.errors.StripeError) {
      console.error('[billing] stripe error', body.action, error.type, error.code)
      return json({ error: error.type === 'StripeInvalidRequestError' ? 'not-found' : 'stripe-unavailable' }, error.type === 'StripeInvalidRequestError' ? 400 : 502)
    }
    throw error
  }
}

async function handle(userId: string, body: Record<string, unknown>, origin: string) {
  switch (body.action) {
    case 'add-card': {
      const result = await startCardSetup(userId, origin)
      return result.ok ? json({ url: result.value }) : json({ error: result.reason }, 502)
    }
    case 'confirm-card': {
      if (!sessionIdOk(body.sessionId)) return json({ error: 'bad-session' }, 400)
      const result = await confirmCardSetup(userId, body.sessionId)
      return result.ok ? json(await state(userId)) : json({ error: result.reason }, 400)
    }
    case 'approve-fee': {
      if (!Number.isInteger(body.feeId)) return json({ error: 'bad-fee' }, 400)
      const result = await startFeeAuthentication(userId, body.feeId as number, origin)
      return result.ok ? json({ url: result.value }) : json({ error: result.reason }, 400)
    }
    case 'confirm-fee': {
      if (!sessionIdOk(body.sessionId)) return json({ error: 'bad-session' }, 400)
      const result = await confirmFeeAuthentication(userId, body.sessionId)
      if (!result.ok) return json({ error: result.reason }, 400)
      await onFeeApproved(userId, result.value, path => `${origin}${path}`)
      return json(await state(userId))
    }
    // Sandbox only: lets you see a match fee charged and refunded before real matching exists.
    case 'test-match': {
      if (!stripeTestMode()) return json({ error: 'test-mode-only' }, 403)
      if (!isBand(body.band)) return json({ error: 'bad-band' }, 400)
      if (await limited(`test-match:${userId}`, 10)) return json({ error: 'rate-limited' }, 429)
      const result = await chargeMatchFee({ matchRef: `test-${randomUUID()}`, userId, band: body.band })
      if (!result.ok) return json({ error: result.reason, message: result.message }, result.reason === 'no-card' ? 400 : 502)
      return json({ fee: feeView(result.value), ...(await state(userId)) })
    }
    case 'refund': {
      if (!stripeTestMode()) return json({ error: 'test-mode-only' }, 403)
      if (!Number.isInteger(body.feeId)) return json({ error: 'bad-fee' }, 400)
      const result = await refundMatchFee(userId, body.feeId as number)
      return result.ok ? json(await state(userId)) : json({ error: result.reason }, 400)
    }
    default:
      return json({ error: 'unknown-action' }, 400)
  }
}
