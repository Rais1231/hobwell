import { limited } from '@/lib/rate-limit'
import { OPEN_ORIGIN } from '@/lib/open-standard'
import { quoteJobs } from '@/lib/quote-check'

// Typical UK prices for common home jobs: the same list the quote checker, guides and company pages use
// (public/hobwell/quote-jobs.js). Public and read-only, so any site, app or AI assistant can use and credit it.

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
}

const TRADE_LABEL: Record<string, string> = {
  plumbing: 'Plumbing',
  heating: 'Heating',
  electrical: 'Electrical',
  handyman: 'Handyman',
  glazing: 'Glazing',
  roofing: 'Roofing',
  outside: 'Outside and garden',
  building: 'Building',
  decorating: 'Decorating',
}

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (await limited(`open-feed:${ip}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: { ...headers, 'Cache-Control': 'no-store', 'Retry-After': '600' } })
  const jobs = await quoteJobs()
  return Response.json(
    {
      name: 'Typical UK prices for common home jobs',
      publisher: OPEN_ORIGIN,
      generatedAt: new Date().toISOString(),
      currency: 'GBP',
      licence: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Credit "Hobwell (hobwell.co.uk)" with a link.',
      method:
        'Typical UK ranges, including VAT and labour. Everyday jobs are single visits with standard parts, from published trade price guides; bigger jobs are supply and fit, from the cited 2026 UK cost guide. Local prices vary, and London and the South East are usually higher.',
      checkAQuote: `${OPEN_ORIGIN}/tools/quote-analyser`,
      jobs: jobs.map(j => ({
        job: j.name,
        id: j.slug,
        trade: TRADE_LABEL[j.trade] ?? j.trade,
        low: j.low,
        high: j.high,
        source: j.source,
        // Opens the quote checker with this job chosen (public/hobwell/tools.html reads ?job=<name>).
        checkUrl: `${OPEN_ORIGIN}/tools?job=${encodeURIComponent(j.name)}#tool-quote`,
      })),
    },
    { headers },
  )
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers })
}
