import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { builderContractBody, toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'builder-contract',
      title: 'Free UK home work agreement generator for builders and homeowners — Hobwell',
      description: 'Write a plain-English agreement for a home job in 60 seconds: the work, price, deposit, payment and dates. Print it, or log it on Hobwell for both sides to confirm. Free.',
      origin: siteOrigin(req),
      wide: true,
    },
    builderContractBody(),
  )
  return htmlResponse(html)
}
