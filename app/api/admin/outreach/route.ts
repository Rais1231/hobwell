import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { isStaff } from '@/lib/matching'
import { draftEmail, findContact, importLocalCompanies, outreachTowns } from '@/lib/outreach-email'
import { limited } from '@/lib/rate-limit'
import { addOutreach, outreachList, removeOutreach, updateOutreach } from '@/lib/trade-outreach'

// Staff only: trade companies being approached to join, with their status and notes (lib/trade-outreach.ts), plus
// the outreach pipeline: import a town's companies, confirm a website and email, draft an email (lib/outreach-email.ts).
export const maxDuration = 60

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })
const list = async () => ({ ...(await outreachList()), towns: outreachTowns() })

async function staff(req: Request): Promise<{ userId: string } | { denied: Response }> {
  const userId = await getUserId(req)
  if (!userId) return { denied: json({ error: 'signed-out' }, 401) }
  if (!(await isStaff(userId))) return { denied: json({ error: 'forbidden' }, 403) }
  return { userId }
}

export async function GET(req: Request) {
  const who = await staff(req)
  return 'denied' in who ? who.denied : json(await list())
}

export async function POST(req: Request) {
  const who = await staff(req)
  if ('denied' in who) return who.denied
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}

  if (body.action === 'add') {
    const result = await addOutreach(body.number)
    if (result === 'ok' || result === 'exists') return json({ ...(await list()), added: result })
    return json({ error: result }, result === 'unavailable' ? 503 : 400)
  }
  if (body.action === 'import') {
    if (await limited(`outreach-import:${who.userId}`, 10, 3600)) return json({ error: 'rate-limited' }, 429)
    const result = await importLocalCompanies(body.town)
    return result.ok ? json({ ...(await list()), imported: { added: result.added, found: result.found } }) : json({ error: result.error }, 400)
  }
  if (body.action === 'contact') {
    if (await limited(`outreach-contact:${who.userId}`, 60, 3600)) return json({ error: 'rate-limited' }, 429)
    const result = await findContact(body.id, body.website)
    return result.ok ? json({ ...(await list()), contact: result }) : json({ error: result.error }, 400)
  }
  if (body.action === 'draft') {
    if (await limited(`outreach-draft:${who.userId}`, 60, 3600)) return json({ error: 'rate-limited' }, 429)
    const [me] = await db.select({ name: user.name }).from(user).where(eq(user.id, who.userId)).limit(1)
    const result = await draftEmail(body.id, me?.name?.trim() || 'The Hobwell team')
    return result.ok ? json({ draft: result }) : json({ error: result.error }, 400)
  }
  const ok =
    body.action === 'update' ? await updateOutreach(body.id, body.status, body.note, body.callBackOn) : body.action === 'remove' ? await removeOutreach(body.id) : false
  return ok ? json(await list()) : json({ error: 'not-allowed' }, 400)
}
