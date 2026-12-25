import { siteOrigin } from '@/lib/check/public-report'
import { loadTemplate, renderPage } from '@/lib/page-template'
import { EXAMPLE, readValues, tryBody, type TryValues } from '@/lib/pages/join-try'
import { clientIp, limited } from '@/lib/rate-limit'

// /join/try: build a sample quote and see what the customer gets, with no account (lib/pages/join-try.ts).

async function page(req: Request, values: TryValues, submitted: boolean) {
  const origin = siteOrigin(req)
  const html = renderPage(
    await loadTemplate('town'),
    {
      title: 'Try Hobwell: see the quote your customer gets — Hobwell',
      description: 'For tradespeople: type in a real job and price and see exactly the quote your customer would get from Hobwell. No account, no card, nothing saved.',
      url: `${origin}/join/try`,
    },
    tryBody(values, origin),
  )
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // A filled-in preview is someone's own job and price: never cached or indexed.
      'Cache-Control': submitted ? 'private, no-store' : 'public, max-age=300, s-maxage=3600',
      ...(submitted ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
      'Referrer-Policy': 'no-referrer',
    },
  })
}

export async function GET(req: Request) {
  return page(req, EXAMPLE, false)
}

export async function POST(req: Request) {
  if (await limited(`join-try:${clientIp(req)}`, 60)) return new Response('Too many previews just now. Please wait a few minutes and try again.', { status: 429, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  const form = await req.formData().catch(() => null)
  return page(req, form ? readValues(form) : EXAMPLE, true)
}
