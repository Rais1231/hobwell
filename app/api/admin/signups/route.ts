import { getUserId } from '@/lib/auth'
import { isStaff } from '@/lib/matching'
import { briefSources, signupSources } from '@/lib/signup-source'

// Staff only: which ads and links new trade accounts, and homeowners' job requests, came from.
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  const [signups, briefs] = await Promise.all([signupSources(), briefSources()])
  return json({ ...signups, briefs })
}
