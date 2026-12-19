import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { tradeCustomers } from '@/lib/matching'

const noStore = { 'Cache-Control': 'private, no-store' }

// A tradesperson's own past customers (jobs that went ahead), so they can rebook them directly.
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return Response.json({ error: 'signed-out' }, { status: 401, headers: noStore })
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return Response.json({ error: 'not-a-trade-account' }, { status: 403, headers: noStore })
  return Response.json({ customers: await tradeCustomers(userId) }, { headers: noStore })
}
