import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { howWeCheckPage } from '@/lib/pages/how-we-check'

export async function GET(req: Request) {
  return htmlResponse(await howWeCheckPage(siteOrigin(req)))
}
