import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { subcontractorsPage } from '@/lib/pages/subcontractors'

export async function GET(req: Request) {
  return htmlResponse(await subcontractorsPage(siteOrigin(req)))
}
