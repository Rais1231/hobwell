import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { getUserId } from '@/lib/auth'
import { ownOpenBrief, recordUpload, refOfPath, removeUpload } from '@/lib/job-media'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function gate(request: Request) {
  const userId = await getUserId(request)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  if (!(await isTrustedAppOrigin(request))) return { error: json({ error: 'forbidden' }, 403) }
  const pathname = ((await request.json().catch(() => null)) as { pathname?: unknown } | null)?.pathname
  return { userId, pathname: typeof pathname === 'string' ? pathname : '' }
}

// POST { pathname }: the browser confirms an upload finished (Blob's own callback can't reach previews or local dev).
export async function POST(request: Request) {
  const g = await gate(request)
  if ('error' in g) return g.error
  const ref = refOfPath(g.pathname)
  const brief = ref ? await ownOpenBrief(g.userId, ref) : null
  if (!brief) return json({ error: 'not-your-brief' }, 403)
  const result = await recordUpload(brief, g.pathname)
  return result.ok ? json({ ok: true }) : json({ error: result.reason }, 400)
}

// DELETE { pathname }: the customer removes one of their files.
export async function DELETE(request: Request) {
  const g = await gate(request)
  if ('error' in g) return g.error
  return (await removeUpload(g.userId, g.pathname)) ? json({ ok: true }) : json({ error: 'not-found' }, 404)
}
