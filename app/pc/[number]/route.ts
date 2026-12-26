import { normaliseNumber } from '@/lib/check/companies-house'
import { recordScan } from '@/lib/postcards'
import { clientIp, limited } from '@/lib/rate-limit'

// The short link printed on postcards (lib/postcards.ts): counts the scan, then opens the company's check page with
// postcard ad tags, so a claim that follows is credited to the postcard.
export async function GET(req: Request, { params }: { params: Promise<{ number: string }> }) {
  const number = normaliseNumber((await params).number.slice(0, 20))
  const origin = new URL(req.url).origin
  if (!number) return Response.redirect(`${origin}/check`, 302)
  if (!(await limited(`postcard-scan:${clientIp(req)}`, 30))) await recordScan(number).catch(() => null)
  const target = new URL(`/check/${number}`, origin)
  target.search = new URLSearchParams({ utm_source: 'postcard', utm_medium: 'post', utm_campaign: 'new-trades' }).toString()
  return new Response(null, { status: 302, headers: { Location: target.toString(), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
}
