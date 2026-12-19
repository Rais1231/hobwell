import { siteOrigin } from '@/lib/check/public-report'
import { messagePage } from '@/lib/pages/message'
import { quotePage, type QuoteMode } from '@/lib/pages/quote'
import { quoteView } from '@/lib/shared-quotes'

const TOKEN = /^[A-Za-z0-9_-]{20,64}$/

// A private quote page. Never cached or indexed: it shows live status and can carry a one-time token.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const quote = await quoteView(id)
  if (!quote) return messagePage('Quote not found', 'This link may be mistyped, or the business may have deleted its account.', { href: '/', label: 'Go to Hobwell' }, 404)
  const search = new URL(req.url).searchParams
  const accept = search.get('accept') ?? ''
  const outcome = search.get('outcome') ?? ''
  const mode: QuoteMode = TOKEN.test(accept) ? { kind: 'accept', token: accept } : TOKEN.test(outcome) ? { kind: 'outcome', token: outcome } : { kind: 'view' }
  const html = await quotePage(quote, mode, siteOrigin(req))
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' },
  })
}
