import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { quoteCheckPage } from '@/lib/pages/quote-check'
import { checkFromParams, quoteJobs } from '@/lib/quote-check'

// The shareable quote check. Results depend only on the link, so they cache well at the edge.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const [jobs, check] = await Promise.all([quoteJobs(), checkFromParams(params)])
  const html = await quoteCheckPage(jobs, check, siteOrigin(req))
  const response = htmlResponse(html)
  if (check) response.headers.set('X-Robots-Tag', 'noindex, follow')
  return response
}
