import { timingSafeEqual } from 'node:crypto'
import { syncGazette } from '@/lib/gazette'
import { refreshDistrictSales } from '@/lib/land-registry'
import { leafletDistricts } from '@/lib/leaflets'
import { runPlanningIngest } from '@/lib/planning'

// Nightly at 02:00 UTC (vercel.json), inside UK PlanIt's and The Gazette's overnight windows: one council's planning
// approvals, then the latest Gazette winding-up petitions (lib/gazette.ts), then homes sold lately in two of the
// leaflet planner's districts (lib/land-registry.ts).
// Called by Vercel Cron with "Authorization: Bearer <CRON_SECRET>"; refuses everything without it.
export const maxDuration = 120

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'not-configured' }, { status: 503 })
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return Response.json({ error: 'forbidden' }, { status: 403 })
  try {
    const planning = await runPlanningIngest()
    const gazette = await syncGazette().catch(error => ({ error: error instanceof Error ? error.message : 'failed' }))
    const sales = await leafletDistricts().then(refreshDistrictSales).catch(error => ({ error: error instanceof Error ? error.message : 'failed' }))
    return Response.json({ ...planning, gazette, sales })
  } catch (error) {
    console.warn('[planning] ingest failed:', error instanceof Error ? error.message : error)
    return Response.json({ error: 'unavailable' }, { status: 502 })
  }
}
