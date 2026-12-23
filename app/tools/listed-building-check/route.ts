import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { listedCheckBody } from '@/lib/pages/listed-check'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'listed-building-check',
      title: 'Planning restrictions checker: listed, green belt, flood — Hobwell',
      description: 'Check a postcode in England against 8 official registers: listed buildings, conservation areas, green belt, flood zones, protected trees and more. Free.',
      origin: siteOrigin(req),
    },
    listedCheckBody(),
  )
  return htmlResponse(html)
}
