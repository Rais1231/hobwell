import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { grantsCheckBody } from '@/lib/pages/grants-check'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'home-grants',
      title: 'Home improvement grants checker: heat pump, insulation, disability grants — Hobwell',
      description: 'Six quick questions to see which UK home grants you may get: £7,500 (or £9,000) Boiler Upgrade Scheme for heat pumps, free Warm Homes upgrades, Disabled Facilities Grants up to £30,000 and 0% VAT on energy-saving work. Free, private, no account.',
      origin: siteOrigin(req),
    },
    grantsCheckBody(),
  )
  return htmlResponse(html)
}
