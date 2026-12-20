import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { latePaymentBody } from '@/lib/pages/late-payment'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'late-payment-interest',
      title: 'Late payment interest calculator (UK): statutory interest and compensation — Hobwell',
      description: 'Work out the statutory interest (8% plus the Bank of England reference rate) and fixed compensation you can claim when a business pays you late, under the Late Payment Act. Free, no account.',
      origin: siteOrigin(req),
    },
    latePaymentBody(),
  )
  return htmlResponse(html)
}
