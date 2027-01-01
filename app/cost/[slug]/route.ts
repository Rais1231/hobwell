import { costJob, costPage } from '@/lib/pages/cost-pages'

// /cost/<job> on the new design (lib/pages/cost-pages.ts). Unknown jobs go to /cost, as before.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const job = await costJob(slug)
  if (!job) return Response.redirect(new URL('/cost', req.url), 308)
  return new Response(await costPage(job), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}
