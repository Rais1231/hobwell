import { siteOrigin } from '@/lib/check/public-report'
import { flyerHtml } from '@/lib/pages/join'
import { qrSvg } from '@/lib/pages/record'

// The printable A4 version of /join. Not indexed; /join is the page to find.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const qr = await qrSvg(`${origin}/business?ref=flyer`)
  return new Response(flyerHtml(qr, origin), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=3600', 'X-Robots-Tag': 'noindex, follow' },
  })
}
