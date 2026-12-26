import { siteOrigin } from '@/lib/check/public-report'
import { countAction, getPartner, PARTNER_ACTIONS, partnerDestination, type PartnerAction } from '@/lib/partners'
import { clientIp, limited } from '@/lib/rate-limit'

// The partner page's forms land here: count what the client did for that partner, then forward to the real tool.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const origin = siteOrigin(req)
  const url = new URL(req.url)
  const partner = await getPartner((await params).slug)
  const to = url.searchParams.get('to')
  const action = (PARTNER_ACTIONS as readonly string[]).includes(to ?? '') ? (to as PartnerAction) : 'check'
  if (!partner) return Response.redirect(`${origin}/check`, 302)
  if (!(await limited(`partner-go:${clientIp(req)}`, 60))) await countAction(partner.slug, action).catch(() => null)
  return new Response(null, {
    status: 302,
    headers: { Location: partnerDestination(origin, partner.slug, action, url.searchParams).toString(), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
