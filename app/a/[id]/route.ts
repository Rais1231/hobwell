import { agreementView, tokenRole } from '@/lib/agreements'
import { siteOrigin } from '@/lib/check/public-report'
import { loadTemplate, renderPage } from '@/lib/page-template'
import { messagePage } from '@/lib/pages/message'
import { agreementRecordBody } from '@/lib/pages/micro-tools'

// A logged home work agreement. Private to whoever has the link: never cached, indexed or passed on in referrers.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await agreementView(id)
  if (!view) return messagePage('Agreement not found', 'This link may be mistyped, or the agreement may have been removed.', { href: '/tools/builder-contract', label: 'Make a home work agreement' }, 404)
  const token = (new URL(req.url).searchParams.get('t') ?? '').slice(0, 64)
  const role = token ? await tokenRole(id, token) : null
  const template = await loadTemplate('town')
  const html = renderPage(
    template,
    { title: `Work agreement: ${view.customerName} and ${view.businessName} — Hobwell`, description: 'A home work agreement logged on Hobwell.', url: `${siteOrigin(req)}/a/${view.id}`, noindex: true },
    `<div class="flex flex-col gap-6 py-10">${agreementRecordBody(view, role, role ? token : '')}</div>`,
  )
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' } })
}
