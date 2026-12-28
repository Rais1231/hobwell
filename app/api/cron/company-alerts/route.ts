import { timingSafeEqual } from 'node:crypto'
import { siteOrigin } from '@/lib/check/public-report'
import { checkCompanyAlerts } from '@/lib/company-alerts'

// Company status alerts, every hour. Vercel's free plan runs its own cron once a day, so GitHub Actions calls this
// hourly (.github/workflows/company-alerts.yml) with ALERTS_TRIGGER_SECRET, a key that can only start this check.
// The daily Vercel cron (CRON_SECRET) is accepted too. Each run reads the live register, so a liquidation, strike-off
// or Gazette petition reaches watchers within the hour. It only emails on a change, so running often is safe.
export const maxDuration = 60

const matches = (given: string, secret: string | undefined) => {
  if (!secret) return false
  const a = Buffer.from(given)
  const b = Buffer.from(`Bearer ${secret}`)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function GET(req: Request) {
  const given = req.headers.get('authorization') ?? ''
  if (!process.env.ALERTS_TRIGGER_SECRET && !process.env.CRON_SECRET) return Response.json({ error: 'not-configured' }, { status: 503 })
  if (!matches(given, process.env.ALERTS_TRIGGER_SECRET) && !matches(given, process.env.CRON_SECRET)) return Response.json({ error: 'forbidden' }, { status: 403 })
  const origin = siteOrigin(req)
  const result = await checkCompanyAlerts(path => `${origin}${path}`)
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
}
