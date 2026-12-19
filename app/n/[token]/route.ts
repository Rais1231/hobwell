import { siteOrigin } from '@/lib/check/public-report'
import { neighbourView } from '@/lib/neighbour-links'
import { messagePage } from '@/lib/pages/message'
import { neighbourPage } from '@/lib/pages/neighbour'

// A customer's neighbour link. Private: never cached or indexed, and the address isn't passed on in referrers.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const view = await neighbourView(token)
  if (!view) return messagePage('Link not found', 'This neighbour link may be mistyped, or the visit may no longer be on Hobwell.', { href: '/', label: 'Go to Hobwell' }, 404)
  const html = await neighbourPage(view, siteOrigin(req))
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' },
  })
}
