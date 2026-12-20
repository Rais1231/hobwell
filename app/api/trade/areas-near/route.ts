import { eq } from 'drizzle-orm'
import { RADIUS_MILES, areasNear, type RadiusMiles } from '@/lib/areas-near'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { limited } from '@/lib/rate-limit'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

/** Districts within a radius of a base postcode, for a business filling in its areas. Read-only: saving goes
 *  through PATCH /api/trade/profile, which validates the areas as usual. */
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return json({ error: 'not-a-trade-account' }, 403)
  if (await limited(`trade-areas-near:${userId}`, 30, 3600)) return json({ error: 'rate-limited' }, 429)

  const url = new URL(req.url)
  const postcode = (url.searchParams.get('postcode') ?? '').slice(0, 10)
  const miles = Number(url.searchParams.get('miles'))
  if (!RADIUS_MILES.includes(miles as RadiusMiles)) return json({ error: 'bad-radius' }, 400)

  const result = await areasNear(postcode, miles as RadiusMiles)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'unavailable' ? 503 : 400)
  return json(result)
}
