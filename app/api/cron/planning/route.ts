import { timingSafeEqual } from 'node:crypto'
import { runPlanningIngest } from '@/lib/planning'

// Nightly at 02:00 UTC (vercel.json), inside UK PlanIt's overnight window: one council's planning approvals per run.
// Called by Vercel Cron with "Authorization: Bearer <CRON_SECRET>"; refuses everything without it.
export const maxDuration = 60

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'not-configured' }, { status: 503 })
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return Response.json({ error: 'forbidden' }, { status: 403 })
  try {
    return Response.json(await runPlanningIngest())
  } catch (error) {
    console.warn('[planning] ingest failed:', error instanceof Error ? error.message : error)
    return Response.json({ error: 'unavailable' }, { status: 502 })
  }
}
