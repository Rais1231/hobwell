import { agreementView, tokenRole } from '@/lib/agreements'
import { messagePage } from '@/lib/pages/message'
import { agreementRecordPage } from '@/lib/pages/agreement-record'

// A logged home work agreement. Private to whoever has the link: never cached, indexed or passed on in referrers.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await agreementView(id)
  if (!view) return messagePage('Agreement not found', 'This link may be mistyped, or the agreement may have been removed.', { href: '/tools/builder-contract', label: 'Make a home work agreement' }, 404)
  const token = (new URL(req.url).searchParams.get('t') ?? '').slice(0, 64)
  const role = token ? await tokenRole(id, token) : null
  // New design since 31 Dec 2026. Rollback: renderPage(loadTemplate('town'), ..., agreementRecordBody(...)).
  const html = agreementRecordPage(view, role, role ? token : '')
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' } })
}
