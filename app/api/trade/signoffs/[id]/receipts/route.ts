import { getUserId } from '@/lib/auth'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { limited } from '@/lib/rate-limit'
import { issueReceipt } from '@/lib/receipts'
import { addReceipt, removeReceipt } from '@/lib/signoff-files'
import { listSignoffs } from '@/lib/signoffs'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function gate(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  if (!(await isTrustedAppOrigin(req))) return { error: json({ error: 'forbidden' }, 403) }
  if (await limited(`signoff-receipts:${userId}`, 40, 3600)) return { error: json({ error: 'rate-limited' }, 429) }
  return { userId }
}

// POST (form data, "file"): the business attaches a materials receipt to its own work record.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await gate(req)
  if ('error' in g) return g.error
  const { id } = await params
  const form = await req.formData().catch(() => null)
  const result = await addReceipt(g.userId, id, form?.get('file') ?? null)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 400)
  return json({ signoffs: await listSignoffs(g.userId) })
}

// DELETE ?file=<id>: the business removes one of its receipts.
export async function DELETE(req: Request) {
  const g = await gate(req)
  if ('error' in g) return g.error
  const fileId = Number(new URL(req.url).searchParams.get('file'))
  const removed = await removeReceipt(g.userId, fileId)
  if (!removed) return json({ error: 'not-found' }, 404)
  if (removed.kind === 'certificate') await issueReceipt(removed.signoffId)
  return json({ signoffs: await listSignoffs(g.userId) })
}
