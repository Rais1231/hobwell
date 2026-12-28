import { getUserId } from '@/lib/auth'
import { bankQueue, reviewBank } from '@/lib/bank-check'
import { isStaff } from '@/lib/matching'

// Staff only: check businesses' bank details against a bank letter or statement (lib/bank-check.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { denied: json({ error: 'signed-out' }, 401) }
  if (!(await isStaff(userId))) return { denied: json({ error: 'forbidden' }, 403) }
  return { userId }
}

export async function GET(req: Request) {
  const s = await staff(req)
  return s.denied ?? json({ items: await bankQueue() })
}

export async function POST(req: Request) {
  const s = await staff(req)
  if (s.denied) return s.denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  if (typeof body.userId !== 'string' || body.userId.length > 100) return json({ error: 'bad-request' }, 400)
  const ok = await reviewBank(body.userId, s.userId, body.status, body.note)
  return ok ? json({ items: await bankQueue() }) : json({ error: 'not-allowed' }, 400)
}
