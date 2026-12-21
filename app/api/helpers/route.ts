import { auth } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { acceptHelper, helpersOverview, inviteHelper, jobsForHelper, removeHelper } from '@/lib/family-helpers'
import { limited } from '@/lib/rate-limit'

// Family helpers (lib/family-helpers.ts). GET: your helpers and the people you help, or with ?for=<id> the
// homeowner's jobs for their active helper. POST: invite, accept or remove. All signed in; nothing here can change
// a job.

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function signedIn(req: Request) {
  const current = await auth.api.getSession({ headers: req.headers })
  return current?.user ? { id: current.user.id, name: current.user.name, email: current.user.email } : null
}

export async function GET(req: Request) {
  const me = await signedIn(req)
  if (!me) return json({ error: 'signed-out' }, 401)
  const forParam = new URL(req.url).searchParams.get('for')
  if (forParam !== null) {
    const briefs = await jobsForHelper(me.id, Number(forParam))
    return briefs ? json({ briefs }) : json({ error: 'not-found' }, 404)
  }
  return json(await helpersOverview(me.id))
}

export async function POST(req: Request) {
  const me = await signedIn(req)
  if (!me) return json({ error: 'signed-out' }, 401)

  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`

  switch (body.action) {
    case 'invite': {
      // Each invite sends an email, so it's kept to a handful a day.
      if (await limited(`helper-invite:${me.id}`, 5, 86_400)) return json({ error: 'rate-limited' }, 429)
      const result = await inviteHelper(me, body.email, link)
      return result.ok ? json(await helpersOverview(me.id)) : json({ error: result.reason }, 400)
    }
    case 'accept': {
      if (await limited(`helper-accept:${me.id}`, 10)) return json({ error: 'rate-limited' }, 429)
      const result = await acceptHelper(me, body.token, link)
      return result.ok ? json({ accepted: result.value.name, ...(await helpersOverview(me.id)) }) : json({ error: result.reason }, 400)
    }
    case 'remove': {
      if (await limited(`helper-remove:${me.id}`, 30)) return json({ error: 'rate-limited' }, 429)
      const result = await removeHelper(me.id, body.id)
      return result.ok ? json(await helpersOverview(me.id)) : json({ error: result.reason }, 404)
    }
    default:
      return json({ error: 'unknown-action' }, 400)
  }
}
