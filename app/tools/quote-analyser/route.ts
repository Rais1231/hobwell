import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { toolPage } from '@/lib/pages/micro-tools'
import { quoteAnalyserBody } from '@/lib/pages/quote-analyser'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'quote-analyser',
      title: 'Quote and contract checker: what’s missing from your builder’s quote? — Hobwell',
      description: 'Paste a builder’s quote, web proposal or accountant’s engagement letter and see what’s clear, what’s missing and what to ask: VAT, payment terms, guarantees, certificates and more. Free, runs in your browser.',
      origin: siteOrigin(req),
    },
    quoteAnalyserBody(),
  )
  return htmlResponse(html)
}
