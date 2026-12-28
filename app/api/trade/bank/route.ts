import { getUserId } from '@/lib/auth'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { bankFor, removeBank, setBank } from '@/lib/bank-check'
import { limited } from '@/lib/rate-limit'

// The signed-in business's own bank details for customers to check (lib/bank-check.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json({ bank: await bankFor(userId) })
}

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await limited(`trade-bank:${userId}`, 5, 3600)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  if (body.action === 'remove') {
    await removeBank(userId)
    return json({ bank: null })
  }
  const result = await setBank(userId, { sortCode: body.sortCode, account: body.account, accountName: body.accountName })
  if (!result.ok) return json({ error: result.error }, result.error === 'not-a-trade' ? 404 : result.error === 'unavailable' ? 503 : 400)
  return json({ bank: await bankFor(userId) })
}
