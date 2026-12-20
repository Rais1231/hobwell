import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { mtdBody } from '@/lib/pages/compliance-tools'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'mtd-check',
      title: 'Does Making Tax Digital apply to me? Free MTD for Income Tax checker — Hobwell',
      description: 'See when Making Tax Digital for Income Tax starts for you (over £50,000 from April 2026, £30,000 from 2027, £20,000 from 2028) and your quarterly deadlines. Free, nothing stored.',
      origin: siteOrigin(req),
    },
    mtdBody(),
  )
  return htmlResponse(html)
}
