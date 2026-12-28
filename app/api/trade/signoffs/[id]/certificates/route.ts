import { getUserId } from '@/lib/auth'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { limited } from '@/lib/rate-limit'
import { issueReceipt } from '@/lib/receipts'
import { addCertificate } from '@/lib/signoff-files'
import { listSignoffs } from '@/lib/signoffs'

// POST (form data: "file", "type", "reference"): the business attaches a certificate to its own work record. The
// signed receipt is reissued so it lists the certificate (type and reference only). Removing one uses the receipts
// route's DELETE, which works for any file on the business's own record.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await limited(`signoff-certificates:${userId}`, 30, 3600)) return json({ error: 'rate-limited' }, 429)
  const { id } = await params
  const form = await req.formData().catch(() => null)
  const result = await addCertificate(userId, id, form?.get('file') ?? null, form?.get('type'), form?.get('reference'))
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : 400)
  await issueReceipt(id)
  return json({ signoffs: await listSignoffs(userId) })
}
