import { countDaily } from '@/lib/daily-count'
import { DISTRICT } from '@/lib/leaflets'

// A leaflet's QR code (/d/hp13): counts the scan for that district, then forwards to the quote check with ad tags,
// so anything that follows is credited to the leaflet. Never cached, so every scan is counted.
const NOT_A_PERSON = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|embedly|headless|lighthouse/i

export async function GET(req: Request, { params }: { params: Promise<{ district: string }> }) {
  const district = (await params).district.toUpperCase()
  const ok = DISTRICT.test(district)
  const purpose = `${req.headers.get('sec-purpose') ?? ''} ${req.headers.get('purpose') ?? ''}`
  if (ok && !/prefetch|prerender/i.test(purpose) && !NOT_A_PERSON.test(req.headers.get('user-agent') ?? '')) await countDaily(`leaflet:${district.toLowerCase()}`)
  const to = new URL('/tools/quote-analyser', req.url)
  to.search = new URLSearchParams({ utm_source: 'leaflet', utm_medium: 'door', utm_campaign: ok ? district.toLowerCase() : 'unknown' }).toString()
  return new Response(null, { status: 302, headers: { Location: to.pathname + to.search, 'Cache-Control': 'no-store' } })
}
