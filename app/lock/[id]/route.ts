import { siteOrigin } from '@/lib/check/public-report'
import { messagePage } from '@/lib/pages/message'
import { signoffPage } from '@/lib/pages/signoff'
import { signoffView, tokenMatches } from '@/lib/signoffs'

// A scope lock and work record. Private to whoever has the link: never cached, indexed or passed on in referrers.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await signoffView(id)
  if (!view) return messagePage('Record not found', 'This link may be mistyped, or the business may have withdrawn the record.', { href: '/', label: 'Go to Hobwell' }, 404)
  const t = (new URL(req.url).searchParams.get('t') ?? '').slice(0, 64)
  const token = t && (await tokenMatches(id, t)) ? t : null
  const html = await signoffPage(view, siteOrigin(req), token)
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } })
}
