import { getUserId } from '@/lib/auth'
import { mostAsked } from '@/lib/company-asks'
import { isStaff } from '@/lib/matching'

// Staff only: the companies homeowners most often asked to get checked (lib/company-asks.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return json({ items: await mostAsked() })
}
