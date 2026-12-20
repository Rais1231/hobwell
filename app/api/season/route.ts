import { currentSeason } from '@/lib/season'

// The homepage seasonal banner. Cached at the edge for 3 hours, the same as the forecasts it's built from.
export async function GET() {
  const season = await currentSeason().catch(() => ({ mode: null, low: null, wind: null }))
  return Response.json(season, { headers: { 'Cache-Control': 'public, max-age=900, s-maxage=10800, stale-while-revalidate=3600' } })
}
