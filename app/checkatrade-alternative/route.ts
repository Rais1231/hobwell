import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { alternativePage } from '@/lib/pages/alternatives'

export async function GET(req: Request) {
  return htmlResponse(await alternativePage(siteOrigin(req), 'checkatrade'))
}
