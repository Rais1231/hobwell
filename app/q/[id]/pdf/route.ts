import { siteOrigin } from '@/lib/check/public-report'
import { quotePdf, quotePdfName } from '@/lib/quote-pdf'
import { clientIp, limited } from '@/lib/rate-limit'
import { quoteView } from '@/lib/shared-quotes'

// The PDF of a quote link. Private like the quote page itself: anyone with the link can open it, nothing else lists it.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }
  if (await limited(`quote-pdf:${clientIp(req)}`, 30)) return new Response('Too many downloads just now. Please try again in a few minutes.', { status: 429, headers })
  const quote = await quoteView((await params).id)
  if (!quote) return new Response('Quote not found.', { status: 404, headers })
  const bytes = await quotePdf(quote, siteOrigin(req))
  const download = new URL(req.url).searchParams.has('download')
  return new Response(Buffer.from(bytes), {
    headers: {
      ...headers,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${quotePdfName(quote)}"`,
    },
  })
}
