import { workRecords } from '@/lib/signoffs'

// The homepage feed of real, anonymised work records. Public and the same for everyone, so cached at the edge.
export async function GET() {
  const records = await workRecords({ limit: 9 }).catch(() => [])
  return Response.json({ records }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } })
}
