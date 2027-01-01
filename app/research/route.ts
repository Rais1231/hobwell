import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { researchIndexPage } from '@/lib/pages/research-pages'
import { pricesReady } from '@/lib/research/prices'

export async function GET(req: Request) {
  return htmlResponse(await researchIndexPage(siteOrigin(req), { pricesLive: await pricesReady() }))
}
