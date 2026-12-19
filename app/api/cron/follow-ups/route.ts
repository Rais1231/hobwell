import { timingSafeEqual } from 'node:crypto'
import { siteOrigin } from '@/lib/check/public-report'
import { retryUnmatched, sendFollowUps } from '@/lib/matching'
import { sendDueReminders, syncCredentialReminders } from '@/lib/reminders'

// Called daily by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>". Refuses everything without the secret.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'not-configured' }, { status: 503 })
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return Response.json({ error: 'forbidden' }, { status: 403 })

  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  const result = await sendFollowUps(link)
  const rematched = await retryUnmatched(link)
  const renewals = await syncCredentialReminders()
  const checkins = await sendDueReminders(link)
  return Response.json({ ...result, rematched, renewals, checkins }, { headers: { 'Cache-Control': 'no-store' } })
}
