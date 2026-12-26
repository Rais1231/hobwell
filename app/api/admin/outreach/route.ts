import { getUserId } from '@/lib/auth'
import { isStaff } from '@/lib/matching'
import { addOutreach, outreachList, removeOutreach, updateOutreach } from '@/lib/trade-outreach'

// Staff only: trade companies being approached to join, with their status and notes (lib/trade-outreach.ts).
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return null
}

export async function GET(req: Request) {
  return (await staff(req)) ?? json(await outreachList())
}

export async function POST(req: Request) {
  const denied = await staff(req)
  if (denied) return denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}

  if (body.action === 'add') {
    const result = await addOutreach(body.number)
    if (result === 'ok' || result === 'exists') return json({ ...(await outreachList()), added: result })
    return json({ error: result }, result === 'unavailable' ? 503 : 400)
  }
  const ok =
    body.action === 'update' ? await updateOutreach(body.id, body.status, body.note, body.callBackOn) : body.action === 'remove' ? await removeOutreach(body.id) : false
  return ok ? json(await outreachList()) : json({ error: 'not-allowed' }, 400)
}
