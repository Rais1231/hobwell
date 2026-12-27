import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { companyVerifyPage, verifyPage } from '@/lib/pages/verify'
import { clientIp, limited } from '@/lib/rate-limit'
import { issueAny } from '@/lib/verification'

const plain = (text: string, status: number) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } })

// /verify/hw_… for a listed business, /verify/<company number> for any UK company.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  // Each view may read Companies House live, so views are limited per visitor.
  if (await limited(`verify-page:${clientIp(req)}`, 60)) return plain('Too many checks just now. Please try again in a few minutes.', 429)
  const origin = siteOrigin(req)
  const v = await issueAny(id, path => `${origin}${path}`).catch(() => null)
  if (!v) return plain('Nothing to check here. Use a Hobwell record ID or a Companies House number.', 404)
  // A company claimed by a listed business gets its full trade check, under its record address.
  if (v.kind === 'trade' && v.id !== id) return Response.redirect(`${origin}/verify/${v.id}`, 302)
  const res = htmlResponse(v.kind === 'trade' ? await verifyPage(v) : await companyVerifyPage(v))
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex')
  return res
}
