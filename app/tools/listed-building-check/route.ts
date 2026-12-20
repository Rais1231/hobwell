import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { listedCheckBody } from '@/lib/pages/listed-check'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'listed-building-check',
      title: 'Is my house listed or in a conservation area? Free postcode checker — Hobwell',
      description: 'Check any postcode in England against the official registers: listed buildings, conservation areas and Article 4 areas, and what each means for windows, extensions, cladding and other work. Free, no account.',
      origin: siteOrigin(req),
    },
    listedCheckBody(),
  )
  return htmlResponse(html)
}
