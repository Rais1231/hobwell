import { siteOrigin } from '@/lib/check/public-report'
import { invoiceView } from '@/lib/invoices'
import { invoicePage } from '@/lib/pages/invoice'
import { messagePage } from '@/lib/pages/message'

// A private invoice or receipt page. Never cached or indexed: it shows live paid status and the customer's address.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const inv = await invoiceView(id)
  if (!inv) return messagePage('Invoice not found', 'This link may be mistyped, or the business may have deleted its account.', { href: '/', label: 'Go to Hobwell' }, 404)
  const html = await invoicePage(inv, siteOrigin(req))
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' },
  })
}
