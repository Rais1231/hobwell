import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { buildingRegsBody } from '@/lib/pages/building-regs'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'building-regs',
      title: 'Do I need Building Regulations approval? Free checker for England — Hobwell',
      description: 'Check whether a home job needs Building Regulations approval, a Gas Safe engineer or a registered electrician, and any planning catch. Boilers, electrics, windows, extensions, lofts and more. Free, no account.',
      origin: siteOrigin(req),
    },
    buildingRegsBody(),
  )
  return htmlResponse(html)
}
