import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { cancelAwaiting, chooseQuote, createBrief, customerBriefs, isOutcome, parseBrief, recordOutcome } from '@/lib/matching'
import { after } from 'next/server'
import { sendLead, validEventId } from '@/lib/meta-capi'
import { recordReferral, referrerFor } from '@/lib/pass-on'
import { alertNewWaitingJob } from '@/lib/recruitment'
import { limited } from '@/lib/rate-limit'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ briefs: await customerBriefs(userId) })
}

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)

  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`

  if (body.action === 'create') {
    if (await limited(`brief-create:${userId}`, 5, 86_400)) return json({ error: 'rate-limited' }, 429)
    const input = parseBrief(body)
    if (!input.ok) return json({ error: input.reason }, 400)
    // "Ask this business for a quote": only a real, ID-checked, unblocked business (the same lookup as pass-on links).
    const requested = body.requestedTrade ? await referrerFor(body.requestedTrade).catch(() => null) : null
    const created = await createBrief(userId, input.value, link, { requestedTradeId: requested?.userId ?? (body.requestedTrade ? 'unknown' : null) })
    if (body.referredBy) await recordReferral(userId, created.ref, body.referredBy)
    // Nobody free for it: tell opted-in tradespeople for that service and district now, after the response is sent.
    if (!created.matched) after(() => alertNewWaitingJob(created.ref, link))
    // Meta's server copy of "a job was sent" (lib/meta-capi.ts): only with advertising consent, and only the service.
    if (validEventId(body.conversionId)) {
      const eventId = body.conversionId
      after(() => sendLead(req, origin, eventId, input.value.service))
    }
    return json(created)
  }

  if (await limited(`brief-action:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  if (!Number.isInteger(body.matchId)) return json({ error: 'bad-match' }, 400)
  const matchId = body.matchId as number

  switch (body.action) {
    case 'choose': {
      const result = await chooseQuote(userId, matchId, link)
      if (!result.ok) return json({ error: result.reason, briefs: await customerBriefs(userId) }, result.reason === 'not-found' ? 404 : 409)
      return json({ state: result.value.state, briefs: await customerBriefs(userId) })
    }
    case 'cancel-waiting': {
      const result = await cancelAwaiting(userId, matchId)
      return result.ok ? json({ briefs: await customerBriefs(userId) }) : json({ error: result.reason }, 404)
    }
    case 'outcome': {
      if (!isOutcome(body.outcome)) return json({ error: 'bad-outcome' }, 400)
      const result = await recordOutcome(userId, matchId, body.outcome)
      return result.ok ? json({ briefs: await customerBriefs(userId) }) : json({ error: result.reason }, 404)
    }
    default:
      return json({ error: 'unknown-action' }, 400)
  }
}
