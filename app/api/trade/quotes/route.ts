import { getUserId } from '@/lib/auth'
import { limited } from '@/lib/rate-limit'
import { createQuote, listQuotes } from '@/lib/shared-quotes'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function readBody(req: Request) {
  try {
    const body = (await req.json()) as unknown
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** The signed-in tradesperson's own quote links. */
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ quotes: await listQuotes(userId) })
}

/** Creates a quote link. Needs a verified ID check (enforced in createQuote). */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-quote:${userId}`, 30, 86_400)) return json({ error: 'rate-limited' }, 429)
  const body = await readBody(req)
  if (!body) return json({ error: 'bad-request' }, 400)
  const result = await createQuote(userId, body)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-a-trade-account' || result.reason === 'identity-not-verified' ? 403 : 400)
  return json({ id: result.value.id, quotes: await listQuotes(userId) }, 201)
}
