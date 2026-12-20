import { siteOrigin } from '@/lib/check/public-report'
import { messagePage } from '@/lib/pages/message'
import { slotPage } from '@/lib/pages/slot'
import { offerView } from '@/lib/slots'

// A homeowner's private free-slot link. Never cached or indexed: it shows live state and carries the token.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const view = await offerView(token).catch(() => null)
  if (!view) return messagePage('Slot not found', 'This link may be mistyped, or the slot has been removed.', { href: '/account', label: 'Go to your account' }, 404)
  const html = await slotPage(view, siteOrigin(req))
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' },
  })
}
