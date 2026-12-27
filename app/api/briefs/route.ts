import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { cancelAwaiting, chooseQuote, createBrief, customerBriefs, isMilestone, isOutcome, parseBrief, recordMilestone, recordOutcome } from '@/lib/matching'
import { after } from 'next/server'
import { sendLead, validEventId } from '@/lib/meta-capi'
import { recordReferral, referrerFor } from '@/lib/pass-on'
import { flagQuote, myFlags } from '@/lib/quote-flags'
import { alertNewWaitingJob } from '@/lib/recruitment'
import { limited } from '@/lib/rate-limit'
import { parseSignupSource } from '@/lib/signup-source'
import { optIn, whatsappReady } from '@/lib/whatsapp'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** The customer's briefs, with their own quiet flags marked on the quotes they flagged. */
async function briefsWithFlags(userId: string) {
  const briefs = await customerBriefs(userId)
  const flags = await myFlags(userId, briefs.flatMap(b => b.quotes.map(q => q.id)))
  return briefs.map(b => ({ ...b, quotes: b.quotes.map(q => ({ ...q, flagged: flags.has(q.id) })) }))
}

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ briefs: await briefsWithFlags(userId) })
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
    const created = await createBrief(userId, input.value, link, { requestedTradeId: requested?.userId ?? (body.requestedTrade ? 'unknown' : null), source: parseSignupSource(body.source) })
    if (body.referredBy) await recordReferral(userId, created.ref, body.referredBy)
    // Ticked "Send me updates on WhatsApp": uses the phone number they just gave, and only if it's a UK mobile.
    if (body.whatsapp === true && (await whatsappReady())) await optIn(userId, input.value.phone, 'brief').catch(() => false)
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
      if (!result.ok) return json({ error: result.reason, briefs: await briefsWithFlags(userId) }, result.reason === 'not-found' ? 404 : 409)
      return json({ state: result.value.state, briefs: await briefsWithFlags(userId) })
    }
    case 'cancel-waiting': {
      const result = await cancelAwaiting(userId, matchId)
      return result.ok ? json({ briefs: await briefsWithFlags(userId) }) : json({ error: result.reason }, 404)
    }
    case 'outcome': {
      if (!isOutcome(body.outcome)) return json({ error: 'bad-outcome' }, 400)
      const result = await recordOutcome(userId, matchId, body.outcome)
      return result.ok ? json({ briefs: await briefsWithFlags(userId) }) : json({ error: result.reason }, 404)
    }
    case 'milestone': {
      if (!isMilestone(body.step)) return json({ error: 'bad-step' }, 400)
      const result = await recordMilestone(userId, matchId, body.step, body)
      if (!result.ok) return json({ error: result.reason, briefs: await briefsWithFlags(userId) }, result.reason === 'not-found' ? 409 : 400)
      return json({ briefs: await briefsWithFlags(userId) })
    }
    case 'flag': {
      if (await limited(`quote-flag:${userId}`, 20, 86_400)) return json({ error: 'rate-limited' }, 429)
      const result = await flagQuote(userId, matchId, body.reason, body.note)
      if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 400)
      return json({ briefs: await briefsWithFlags(userId) })
    }
    default:
      return json({ error: 'unknown-action' }, 400)
  }
}
