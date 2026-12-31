import { siteLookupCount } from '@/lib/check/demand'

// The homepage's real usage number: company checks on Hobwell in the last 30 days (lib/check/demand.ts). Only a
// total, never which companies. Cached for an hour at the edge; the page hides it below SHOW_FROM.
const SHOW_FROM = 100

export async function GET() {
  const checks = await siteLookupCount()
  return Response.json(
    { checks: checks >= SHOW_FROM ? checks : null },
    { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
  )
}
