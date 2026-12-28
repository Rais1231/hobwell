import { getUserId } from '@/lib/auth'
import { leafletTargets } from '@/lib/leaflets'
import { isStaff } from '@/lib/matching'

// Staff only: where to put leaflets this month (lib/leaflets.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return json(await leafletTargets(90))
}
