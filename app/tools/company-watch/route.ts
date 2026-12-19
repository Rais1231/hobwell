import { normaliseNumber } from '@/lib/check/companies-house'
import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { companyWatchBody, toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  // Company check pages can link here with ?number= to prefill it.
  const prefill = normaliseNumber((new URL(req.url).searchParams.get('number') ?? '').slice(0, 20)) ?? ''
  const html = await toolPage(
    {
      slug: 'company-watch',
      title: 'Free UK company status alerts: insolvency and strike-off — Hobwell',
      description: 'Watch any UK limited company and get an email if Companies House shows insolvency, a strike-off proposal, dissolution or overdue accounts. Free, checked daily.',
      origin: siteOrigin(req),
    },
    companyWatchBody(prefill),
  )
  return htmlResponse(html)
}
