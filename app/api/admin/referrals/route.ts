import { getUserId } from '@/lib/auth'
import { referralSummary } from '@/lib/check/referrals'
import { isStaff } from '@/lib/matching'

// Staff only: which websites send people to companies' check pages (lib/check/referrals.ts).
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return json(await referralSummary(30))
}
