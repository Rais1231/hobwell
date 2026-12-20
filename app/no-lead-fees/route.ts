import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { leadFeesPage } from '@/lib/pages/lead-fees'

export async function GET(req: Request) {
  return htmlResponse(await leadFeesPage(siteOrigin(req)))
}
