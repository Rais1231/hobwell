import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { townHubPage } from '@/lib/pages/town'
import { townBySlug } from '@/lib/towns'

const town = townBySlug('high-wycombe')!

export async function GET(req: Request) {
  return htmlResponse(await townHubPage(town, siteOrigin(req)))
}
