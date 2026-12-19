import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { reviewCredential, reviewQueue } from '@/lib/credential-review'
import { isStaff } from '@/lib/matching'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  if (!(await isStaff(userId))) return { error: json({ error: 'forbidden' }, 403) }
  return { userId }
}

export async function GET(req: Request) {
  const who = await staff(req)
  if ('error' in who) return who.error
  return json(await reviewQueue())
}

/** Records the team's check of one credential against the official register. */
export async function POST(req: Request) {
  const who = await staff(req)
  if ('error' in who) return who.error
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const result = await reviewCredential(who.userId, body, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.error }, result.status)
  return json(await reviewQueue())
}
