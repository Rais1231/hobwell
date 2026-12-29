import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { whatsNewPage } from '@/lib/pages/whats-new'

// "What's new on Hobwell", built from the updates collection in .v0-cms (lib/pages/whats-new.ts).
export async function GET(req: Request) {
  return htmlResponse(await whatsNewPage(siteOrigin(req)))
}
