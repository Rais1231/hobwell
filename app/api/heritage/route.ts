import { heritageFor } from '@/lib/heritage'
import { clientIp, limited } from '@/lib/rate-limit'

// Public data about a postcode (listed buildings, conservation areas, Article 4 areas), so the answer can be cached.
export async function GET(req: Request) {
  if (await limited(`heritage:${clientIp(req)}`, 60)) return Response.json({ error: 'rate-limited' }, { status: 429 })
  const result = await heritageFor(new URL(req.url).searchParams.get('postcode'))
  if (!result.ok) {
    const status = result.reason === 'bad-postcode' ? 400 : result.reason === 'not-found' ? 404 : 503
    return Response.json({ error: result.reason }, { status, headers: { 'Cache-Control': 'no-store' } })
  }
  return Response.json(result.value, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } })
}
