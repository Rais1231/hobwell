import { limited } from '@/lib/rate-limit'
import { OPEN_FORMAT, OPEN_ORIGIN, openTrades } from '@/lib/open-standard'

// Public and read-only: any site may fetch it. Cached at the edge for an hour.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
}

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (await limited(`open-feed:${ip}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: { ...headers, 'Cache-Control': 'no-store', 'Retry-After': '600' } })
  const trades = await openTrades()
  return Response.json(
    { format: OPEN_FORMAT, generatedAt: new Date().toISOString(), publisher: OPEN_ORIGIN, licence: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Credit "Hobwell".', schema: `${OPEN_ORIGIN}/api/open/v1/schema`, count: trades.length, trades },
    { headers },
  )
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers })
}
