import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { quoteCheckPage } from '@/lib/pages/quote-check'
import { realPricesFor } from '@/lib/price-index'
import { checkFromParams, companyToken, quoteJobs } from '@/lib/quote-check'
import { clientIp, limited } from '@/lib/rate-limit'

// The shareable quote check. Results depend only on the link, so they cache well at the edge.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const params = url.searchParams

  // A company number from the form is looked up once, then swapped for signed facts, so the shareable link (and
  // the browser's address bar) never shows which business it was.
  const number = (params.get('company') ?? '').trim()
  if (params.has('company')) {
    params.delete('company')
    params.delete('co')
    params.delete('nocompany')
    if (number) {
      const token = (await limited(`quote-check-company:${clientIp(req)}`, 30)) ? null : await companyToken(number)
      if (token) params.set('co', token)
      else params.set('nocompany', '1')
    }
    return new Response(null, { status: 303, headers: { Location: `${url.pathname}?${params.toString()}`, 'Cache-Control': 'no-store' } })
  }

  const [jobs, check] = await Promise.all([quoteJobs(), checkFromParams(params)])
  const realPrices = check ? await realPricesFor(check.job.slug).catch(() => null) : null
  const html = await quoteCheckPage(jobs, check, siteOrigin(req), { companyNotFound: params.get('nocompany') === '1', realPrices, example: params.get('example') === '1' })
  const response = htmlResponse(html)
  if (check) response.headers.set('X-Robots-Tag', 'noindex, follow')
  return response
}
