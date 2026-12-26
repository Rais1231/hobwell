import { getUserId } from '@/lib/auth'
import { isStaff } from '@/lib/matching'
import { openFlags, resolveFlag } from '@/lib/quote-flags'

// Staff only: customers' quiet flags on quotes, with the objective checks run when each was flagged.
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return null
}

export async function GET(req: Request) {
  return (await staff(req)) ?? json({ flags: await openFlags() })
}

export async function POST(req: Request) {
  const denied = await staff(req)
  if (denied) return denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  return (await resolveFlag(body.id, body.resolution)) ? json({ flags: await openFlags() }) : json({ error: 'not-allowed' }, 400)
}
