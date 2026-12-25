import { liveNumbers } from '@/lib/live-numbers'

// The homepage's live numbers (lib/live-numbers.ts): only those that have reached the threshold, so often none.
export async function GET() {
  const numbers = await liveNumbers().catch(error => {
    console.warn('[live-numbers] unavailable:', error instanceof Error ? error.message : error)
    return null
  })
  if (!numbers) return Response.json({ numbers: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  return Response.json({ numbers, updated: new Date().toISOString() }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=86400' } })
}
