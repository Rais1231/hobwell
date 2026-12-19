import { siteOrigin } from '@/lib/check/public-report'
import { nationalServiceBySlug } from '@/lib/national-services'
import { htmlResponse } from '@/lib/page-template'
import { nationalServicePage } from '@/lib/pages/town'

const service = nationalServiceBySlug('web-developers')!

export async function GET(req: Request) {
  return htmlResponse(await nationalServicePage(service, siteOrigin(req)))
}
