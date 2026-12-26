import { getUserId } from '@/lib/auth'
import { isStaff } from '@/lib/matching'
import { addPartner, listPartners, removePartner } from '@/lib/partners'

// Staff only: agent partners with a free check page (lib/partners.ts), and what their clients did from it.
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return null
}

export async function GET(req: Request) {
  return (await staff(req)) ?? json({ items: await listPartners() })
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
    const result = await addPartner({ name: body.name, website: body.website, town: body.town })
    return result.ok ? json({ items: await listPartners(), added: result.slug }) : json({ error: result.error }, 400)
  }
  if (body.action === 'remove') return (await removePartner(body.slug)) ? json({ items: await listPartners() }) : json({ error: 'not-found' }, 404)
  return json({ error: 'not-allowed' }, 400)
}
