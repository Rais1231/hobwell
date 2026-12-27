import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { costIndexPage } from '@/lib/pages/cost'

export async function GET(req: Request) {
  return htmlResponse(await costIndexPage(siteOrigin(req)))
}
