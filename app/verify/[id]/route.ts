import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { verifyPage } from '@/lib/pages/verify'
import { clientIp, limited } from '@/lib/rate-limit'
import { issueVerification } from '@/lib/verification'

const plain = (text: string, status: number) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } })

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Each view may read Companies House live, so views are limited per visitor.
  if (await limited(`verify-page:${clientIp(req)}`, 60)) return plain('Too many checks just now. Please try again in a few minutes.', 429)
  const origin = siteOrigin(req)
  const v = await issueVerification(id, path => `${origin}${path}`).catch(() => null)
  if (!v) return plain('No listed business here.', 404)
  const res = htmlResponse(await verifyPage(v))
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex')
  return res
}
