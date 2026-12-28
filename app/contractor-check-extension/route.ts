import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { contractorExtensionPage } from '@/lib/pages/contractor-extension'

export async function GET(req: Request) {
  return htmlResponse(await contractorExtensionPage(siteOrigin(req)))
}
