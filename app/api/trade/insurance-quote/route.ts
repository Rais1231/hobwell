import { getUserId } from '@/lib/auth'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { insuranceInterest, setInsuranceInterest } from '@/lib/insurance-interest'
import { limited } from '@/lib/rate-limit'

// The signed-in business's own "send me an insurance quote at renewal" choice (lib/insurance-interest.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  const state = await insuranceInterest(userId)
  return state ? json(state) : json({ error: 'not-a-trade' }, 404)
}

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await limited(`insurance-interest:${userId}`, 10, 3600)) return json({ error: 'rate-limited' }, 429)
  let wanted: unknown = null
  try {
    wanted = ((await req.json()) as { wanted?: unknown })?.wanted
  } catch {}
  if (typeof wanted !== 'boolean') return json({ error: 'bad-request' }, 400)
  if (!(await setInsuranceInterest(userId, wanted))) return json({ error: 'not-a-trade' }, 404)
  return json(await insuranceInterest(userId))
}
