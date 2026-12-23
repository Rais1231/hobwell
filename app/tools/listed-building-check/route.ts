import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { listedCheckBody } from '@/lib/pages/listed-check'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'listed-building-check',
      title: 'Planning restrictions on my home? Listed, conservation, green belt, flood: free postcode check — Hobwell',
      description: 'Check any postcode in England against eight official registers at once: listed buildings, conservation and Article 4 areas, green belt, National Landscapes, flood zones, tree preservation orders and scheduled monuments, and what each means for your work. Free, no account.',
      origin: siteOrigin(req),
    },
    listedCheckBody(),
  )
  return htmlResponse(html)
}
