import { verifyConfirm } from '@/lib/agreements'
import { clientIp, limited } from '@/lib/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** The "Confirm I agree" button on the record page. POST only, so opening an email link never confirms anything. */
export async function POST(req: Request) {
  if (await limited(`agreement-verify:${clientIp(req)}`, 20)) return json({ error: 'rate-limited' }, 429)
  let token = ''
  try {
    token = String(((await req.json()) as { token?: unknown })?.token ?? '')
  } catch {}
  const done = await verifyConfirm(token)
  if (!done) return json({ error: 'expired' }, 410)
  return json({ ok: true, id: done.id, role: done.role })
}
