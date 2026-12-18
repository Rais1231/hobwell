import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { declineMatch, parseQuote, reportNoReply, sendQuote, tradeJobs } from '@/lib/matching'
import { limited } from '@/lib/rate-limit'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function tradeUser(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return { error: json({ error: 'not-a-trade-account' }, 403) }
  return { userId }
}

export async function GET(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  return json({ jobs: await tradeJobs(who.userId) })
}

export async function POST(req: Request) {
  const who = await tradeUser(req)
  if ('error' in who) return who.error
  if (await limited(`trade-jobs:${who.userId}`, 60)) return json({ error: 'rate-limited' }, 429)

  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  if (!Number.isInteger(body.matchId)) return json({ error: 'bad-match' }, 400)
  const matchId = body.matchId as number

  let result: { ok: true; value: unknown } | { ok: false; reason: string }
  switch (body.action) {
    case 'quote': {
      const quote = parseQuote(body)
      if (!quote.ok) return json({ error: quote.reason }, 400)
      const origin = siteOrigin(req)
      result = await sendQuote(who.userId, matchId, quote.value, path => `${origin}${path}`)
      break
    }
    case 'decline':
      result = await declineMatch(who.userId, matchId)
      break
    case 'no-reply':
      result = await reportNoReply(who.userId, matchId)
      break
    default:
      return json({ error: 'unknown-action' }, 400)
  }
  if (!result.ok) return json({ error: result.reason }, 400)
  return json({ result: result.value, jobs: await tradeJobs(who.userId) })
}
