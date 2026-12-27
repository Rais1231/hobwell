import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { costJob, costPage } from '@/lib/pages/cost'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const job = await costJob(slug)
  if (!job) return Response.redirect(new URL('/cost', req.url), 308)
  return htmlResponse(await costPage(siteOrigin(req), job))
}
