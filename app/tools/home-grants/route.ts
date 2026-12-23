import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { grantsCheckBody } from '@/lib/pages/grants-check'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'home-grants',
      title: 'Home grants checker: heat pump and insulation — Hobwell',
      description: 'Which home grants can you get? Six questions: £7,500 heat pump grant, free Warm Homes upgrades, Disabled Facilities Grants and 0% VAT. Free.',
      origin: siteOrigin(req),
    },
    grantsCheckBody(),
  )
  return htmlResponse(html)
}
