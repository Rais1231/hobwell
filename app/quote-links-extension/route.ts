import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { quoteExtensionPage } from '@/lib/pages/quote-extension'

export async function GET(req: Request) {
  return htmlResponse(await quoteExtensionPage(siteOrigin(req)))
}
