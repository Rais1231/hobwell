import { getUserId } from '@/lib/auth'
import { markTold, setHidden, staffReports } from '@/lib/doorstep'
import { isStaff } from '@/lib/matching'

// Staff only: doorstep reports with their notes, live warnings, hiding a report, and noting Trading Standards.
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return null
}

export async function GET(req: Request) {
  return (await staff(req)) ?? json(await staffReports())
}

export async function POST(req: Request) {
  const denied = await staff(req)
  if (denied) return denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const ok = body.action === 'hide' ? await setHidden(body.id, body.hidden) : body.action === 'told' ? await markTold(body.district) : false
  return ok ? json(await staffReports()) : json({ error: 'bad-request' }, 400)
}
