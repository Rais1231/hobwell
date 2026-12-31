import { htmlResponse } from '@/lib/page-template'
import { quoteCheckerPage } from '@/lib/pages/quote-checker'
import { realPricesFor } from '@/lib/price-index'
import { checkFromParams, companyToken, quoteJobs } from '@/lib/quote-check'
import { quoteInboxReady } from '@/lib/quote-inbox'
import { clientIp, limited } from '@/lib/rate-limit'

// The quote checker, served at /tools/quote-analyser (next.config.mjs). With ?job=&price= it also answers
// "Is this price fair?" (lib/pages/quote-checker.ts). Results depend only on the link, so they cache well.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams

  // A company number from the form is looked up once, then swapped for signed facts, so the shareable link (and the
  // address bar) never shows which business it was.
  if (params.has('company')) {
    const number = (params.get('company') ?? '').trim()
    params.delete('company')
    params.delete('co')
    params.delete('nocompany')
    if (number) {
      const token = (await limited(`quote-check-company:${clientIp(req)}`, 30)) ? null : await companyToken(number)
      if (token) params.set('co', token)
      else params.set('nocompany', '1')
    }
    return new Response(null, { status: 303, headers: { Location: `/tools/quote-analyser?${params.toString()}#price-result`, 'Cache-Control': 'no-store' } })
  }

  const [jobs, check, inboxReady] = await Promise.all([quoteJobs(), checkFromParams(params), quoteInboxReady().catch(() => false)])
  const realPrices = check ? await realPricesFor(check.job.slug).catch(() => null) : null
  const loose = Number((params.get('price') ?? '').replace(/[£,\s]/g, ''))
  const prefillPrice = !check && loose >= 1 && loose <= 100_000 ? Math.round(loose) : null
  return htmlResponse(
    quoteCheckerPage({ check, jobs, realPrices, inboxReady, example: params.get('example') === '1', companyNotFound: params.get('nocompany') === '1', prefillPrice }),
  )
}
