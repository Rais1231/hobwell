import { timingSafeEqual } from 'node:crypto'
import { recheckDemand } from '@/lib/check/demand'
import { siteOrigin } from '@/lib/check/public-report'
import { checkCompanyAlerts } from '@/lib/company-alerts'
import { sendDateReminders } from '@/lib/date-reminders'
import { deleteOldReports, sendDoorstepAlerts } from '@/lib/doorstep'
import { runGooglePromise } from '@/lib/google-promise'
import { sendGrowthAdvice } from '@/lib/growth-advisor'
import { resubmitSitemap } from '@/lib/indexnow'
import { sendNewTradesReport } from '@/lib/new-trades'
import { sendPlanningDigests } from '@/lib/planning'
import { sendSearchReport } from '@/lib/search-console'
import { checkCompanies } from '@/lib/company-watch'
import { deleteOldMedia } from '@/lib/job-media'
import { sendJobAlerts, sendStaffDemand } from '@/lib/recruitment'
import { expandDirectRequests, retryUnmatched, sendDayBeforeTradeReminders, sendFollowUps, sendStartDayReminders } from '@/lib/matching'
import { sendDueReminders, syncCredentialReminders } from '@/lib/reminders'
import { sendBankInvites } from '@/lib/bank-nudges'
import { sendSetupNudges } from '@/lib/setup-nudges'

// Called daily by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>". Refuses everything without the secret.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'not-configured' }, { status: 503 })
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return Response.json({ error: 'forbidden' }, { status: 403 })

  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  // Companies House first, so a company closed overnight isn't re-matched by retryUnmatched below.
  const companies = await checkCompanies(link)
  const result = await sendFollowUps(link)
  const startDays = await sendStartDayReminders(link).catch(error => {
    console.warn('[cron] start day reminders failed:', error instanceof Error ? error.message : error)
    return null
  })
  const dayBefore = await sendDayBeforeTradeReminders(link).catch(error => {
    console.warn('[cron] day-before trade reminders failed:', error instanceof Error ? error.message : error)
    return null
  })
  const rematched = await retryUnmatched(link)
  // Briefs sent to one business by name, whose two days of first refusal are over without a quote.
  const directExpanded = await expandDirectRequests(link).catch(error => {
    console.warn('[cron] direct request expansion failed:', error instanceof Error ? error.message : error)
    return 0
  })
  const renewals = await syncCredentialReminders()
  const checkins = await sendDueReminders(link)
  // After rematching, so only jobs still waiting are counted.
  const staffDemand = await sendStaffDemand(link)
  const jobAlerts = await sendJobAlerts(link)
  const companyAlerts = await checkCompanyAlerts(link)
  // Landlord safety and Making Tax Digital reminders people asked for (lib/reminders.ts).
  const dateReminders = await sendDateReminders(link).catch(error => {
    console.warn('[cron] date reminders failed:', error instanceof Error ? error.message : error)
    return 0
  })
  // Mondays: the Search Console report for the team (lib/search-console.ts). Off until GSC_CLIENT_ID, GSC_CLIENT_SECRET and GSC_REFRESH_TOKEN (or GSC_SERVICE_ACCOUNT_JSON) are set.
  const searchReport = await sendSearchReport(link).catch(error => {
    console.warn('[cron] search report failed:', error instanceof Error ? error.message : error)
    return null
  })
  // Mondays: three changes worth making this week, written by AI from totals only (lib/growth-advisor.ts).
  const growthAdvice = await sendGrowthAdvice(link).catch(error => {
    console.warn('[cron] growth advice failed:', error instanceof Error ? error.message : error)
    return null
  })
  // Mondays: trade companies registered near Hobwell's towns in the past week, for the team to invite (lib/new-trades.ts).
  const planningDigests = await sendPlanningDigests(link).catch(error => {
    console.warn('[cron] planning digests failed:', error instanceof Error ? error.message : error)
    return null
  })
  const newTrades = await sendNewTradesReport(link).catch(error => {
    console.warn('[cron] new trades report failed:', error instanceof Error ? error.message : error)
    return null
  })
  // Mondays: every sitemap page to IndexNow, so the week's new pages reach Bing quickly (lib/indexnow.ts).
  const sitemapSubmitted = await resubmitSitemap().catch(error => {
    console.warn('[cron] sitemap resubmit failed:', error instanceof Error ? error.message : error)
    return null
  })
  // Mondays: doorstep warnings to people who asked for their area; daily: reports older than 90 days go (lib/doorstep.ts).
  const doorstepAlerts = await sendDoorstepAlerts(link).catch(error => {
    console.warn('[cron] doorstep alerts failed:', error instanceof Error ? error.message : error)
    return null
  })
  const doorstepDeleted = await deleteOldReports().catch(error => {
    console.warn('[cron] doorstep cleanup failed:', error instanceof Error ? error.message : error)
    return 0
  })
  // Customers' job photos and videos are kept for a few months only (lib/job-media.ts).
  const mediaDeleted = await deleteOldMedia().catch(error => {
    console.warn('[cron] media cleanup failed:', error instanceof Error ? error.message : error)
    return 0
  })
  // Companies indexed because people looked them up drop out once they stop qualifying (lib/check/demand.ts).
  const demandRemoved = await recheckDemand().catch(error => {
    console.warn('[cron] demand recheck failed:', error instanceof Error ? error.message : error)
    return 0
  })
  // Google setup orders past their 3-working-day deadline are refunded automatically (lib/google-promise.ts).
  const googlePromise = await runGooglePromise(link).catch(error => {
    console.warn('[cron] google promise failed:', error instanceof Error ? error.message : error)
    return null
  })
  // Businesses that signed up and stopped partway: what's left, at most twice (lib/setup-nudges.ts).
  const setupNudges = await sendSetupNudges(link).catch(error => {
    console.warn('[cron] setup nudges failed:', error instanceof Error ? error.message : error)
    return 0
  })
  // Listed, checked businesses without bank details: a one-off invite to add them (lib/bank-nudges.ts).
  const bankInvites = await sendBankInvites(link).catch(error => {
    console.warn('[cron] bank invites failed:', error instanceof Error ? error.message : error)
    return 0
  })
  return Response.json({ ...result, bankInvites, startDays, dayBefore, rematched, renewals, checkins, companies, staffDemand, jobAlerts, companyAlerts, dateReminders, searchReport, growthAdvice, newTrades, planningDigests, sitemapSubmitted, doorstepAlerts, doorstepDeleted, mediaDeleted, demandRemoved, directExpanded, googlePromise, setupNudges }, { headers: { 'Cache-Control': 'no-store' } })
}
