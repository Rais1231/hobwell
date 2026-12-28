import { timingSafeEqual } from 'node:crypto'
import { runNewSites } from '@/lib/new-sites'

// Daily at 03:30 UTC (vercel.json): websites of newly registered trade companies (lib/new-sites.ts).
// Called by Vercel Cron with "Authorization: Bearer <CRON_SECRET>"; refuses everything without it.
export const maxDuration = 300

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'not-configured' }, { status: 503 })
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return Response.json({ error: 'forbidden' }, { status: 403 })
  try {
    return Response.json(await runNewSites())
  } catch (error) {
    console.warn('[new-sites] failed:', error instanceof Error ? error.message : error)
    return Response.json({ error: 'unavailable' }, { status: 502 })
  }
}
