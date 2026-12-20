import { referenceRate } from '@/lib/base-rate'
import { clientIp, limited } from '@/lib/rate-limit'

// The Late Payment Act reference rate for a debt that became overdue on ?overdue=YYYY-MM-DD. Public data, cached.
export async function GET(req: Request) {
  if (await limited(`base-rate:${clientIp(req)}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429 })
  const overdue = new URL(req.url).searchParams.get('overdue') ?? ''
  try {
    const result = await referenceRate(overdue)
    if (!result) return Response.json({ error: 'bad-date' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
    return Response.json(result, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=21600' } })
  } catch (error) {
    console.warn('[base-rate] lookup failed:', error instanceof Error ? error.message : error)
    return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
