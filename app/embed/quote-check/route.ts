import { siteOrigin } from '@/lib/check/public-report'
import { embedQuoteCheck } from '@/lib/pages/embed'
import { checkFromParams, quoteJobs } from '@/lib/quote-check'

// The partner widget. Public, read-only and cached by job and price; framing is allowed for /embed/ only.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const jobs = await quoteJobs()
  const result = params.has('price') ? await checkFromParams(params) : null
  const job = (params.get('job') ?? '').slice(0, 80)
  const price = (params.get('price') ?? '').replace(/[^\d.]/g, '').slice(0, 9)
  return new Response(embedQuoteCheck(siteOrigin(req), jobs, result, { job, price }), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
      'X-Robots-Tag': 'noindex, follow',
    },
  })
}
