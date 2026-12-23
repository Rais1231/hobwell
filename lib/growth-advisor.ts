import 'server-only'
import { generateText, Output } from 'ai'
import { and, count, eq, gte, isNotNull, lt, sql } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { staffGrowthAdviceEmail } from '@/lib/email-templates'
import { opportunities, searchConsoleConfigured, searchRows } from '@/lib/search-console'
import { feedbackSummary } from '@/lib/visitor-feedback'
import { doorstepSummary } from '@/lib/doorstep'
import { letterScanSummary } from '@/lib/letter-scans'
import sitemap from '@/app/sitemap'

// The weekly growth advisor for the Hobwell team (run from the daily cron, on Mondays, after the search report).
// It gathers totals only, never a person's details or a job's text: the funnel this week against last week, jobs
// still waiting for a business, and the Search Console opportunities. AI turns them into the three changes most
// worth making, each tied to the evidence. Staff can also run it on demand (app/api/admin/growth-advice).

const MODEL = 'anthropic/claude-sonnet-5.5'
const DAY = 86_400_000

async function funnelBetween(from: Date, to: Date) {
  const inWindow = (column: AnyPgColumn) => and(gte(column, from), lt(column, to))
  const [[accounts], [trades], [posted], [quoted], [chosen]] = await Promise.all([
    db.select({ n: count() }).from(user).where(and(inWindow(user.createdAt), sql`not exists (select 1 from ${tradeAccount} where ${tradeAccount.userId} = ${user.id})`)),
    db.select({ n: count() }).from(tradeAccount).where(inWindow(tradeAccount.createdAt)),
    db.select({ n: count() }).from(jobBrief).where(inWindow(jobBrief.createdAt)),
    db
      .select({ n: count() })
      .from(jobBrief)
      .where(and(inWindow(jobBrief.createdAt), sql`exists (select 1 from ${briefMatch} where ${briefMatch.briefId} = ${jobBrief.id} and ${briefMatch.quotePence} is not null)`)),
    db.select({ n: count() }).from(briefMatch).where(and(isNotNull(briefMatch.chosenAt), inWindow(briefMatch.chosenAt))),
  ])
  return { newHomeownerAccounts: accounts.n, newTradeAccounts: trades.n, jobsPosted: posted.n, jobsThatGotAQuote: quoted.n, quotesChosen: chosen.n }
}

/** Everything the advisor looks at. Totals only: safe to send to the model and to show staff. */
export async function growthData(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * DAY)
  const twoWeeksAgo = new Date(now.getTime() - 14 * DAY)
  const monthAgo = new Date(now.getTime() - 28 * DAY)

  const [thisWeek, lastWeek, waiting, [firstQuote], search, map, survey, doorstep, letters] = await Promise.all([
    funnelBetween(weekAgo, now),
    funnelBetween(twoWeeksAgo, weekAgo),
    db
      .select({ service: jobBrief.service, area: jobBrief.outward, jobs: count() })
      .from(jobBrief)
      .where(and(eq(jobBrief.status, 'unmatched'), gte(jobBrief.createdAt, monthAgo)))
      .groupBy(jobBrief.service, jobBrief.outward)
      .orderBy(sql`count(*) desc`)
      .limit(8),
    db
      .select({
        hours: sql<number | null>`percentile_cont(0.5) within group (order by extract(epoch from (${sql`(select min(${briefMatch.quotedAt}) from ${briefMatch} where ${briefMatch.briefId} = ${jobBrief.id})`} - ${jobBrief.createdAt})) / 3600)`,
      })
      .from(jobBrief)
      .where(gte(jobBrief.createdAt, monthAgo)),
    searchConsoleConfigured()
      ? searchRows()
          .then(rows => (rows ? { ...opportunities(rows), totalClicks: rows.reduce((n, r) => n + r.clicks, 0), totalImpressions: rows.reduce((n, r) => n + r.impressions, 0) } : null))
          .catch(() => null)
      : Promise.resolve(null),
    sitemap().catch(() => []),
    feedbackSummary(now).catch(() => []),
    doorstepSummary(now).catch(() => null),
    letterScanSummary(now)
      .then(s => ({ lettersScanned: s.lettersScanned, newThisWeek: s.newThisWeek }))
      .catch(() => null),
  ])

  const path = (url: string) => {
    try {
      return new URL(url).pathname
    } catch {
      return url
    }
  }
  const slim = (rows: { query: string; page: string; clicks: number; impressions: number; position: number }[]) =>
    rows.map(r => ({ search: r.query, page: path(r.page), impressions: r.impressions, clicks: r.clicks, position: Math.round(r.position * 10) / 10 }))

  return {
    week: { from: weekAgo.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) },
    funnel: { thisWeek, lastWeek },
    medianHoursToFirstQuoteLast28Days: firstQuote?.hours == null ? null : Math.round(Number(firstQuote.hours) * 10) / 10,
    jobsWaitingForABusinessLast28Days: waiting,
    search: search
      ? {
          last28Days: { clicks: search.totalClicks, impressions: search.totalImpressions },
          nearPageOne: slim(search.nearPageOne),
          seenButRarelyClicked: slim(search.lowClicks),
          appearingFor: slim(search.appearing),
        }
      : 'Search Console is not connected yet.',
    // Anonymous answers to the one-question survey (lib/visitor-feedback.ts): why people didn't send a job.
    visitorSurvey: survey,
    // The doorstep scam radar (lib/doorstep.ts): anonymous reports this week and live warnings. Totals only.
    doorstepRadar: doorstep,
    // Letters to new trade companies (lib/letter-scans.ts): how many letters' QR codes were scanned, in total and new this week.
    tradeLetters: letters,
    // The pages that exist, so advice improves real pages. Individual company and record pages are left out.
    pages: [...new Set(map.map(entry => path(entry.url)).filter(p => !/^\/(check|r)\/[^/]+$/.test(p)))].slice(0, 150),
  }
}

const adviceSchema = z.object({
  summary: z.string().describe('Two sentences on how the week went, using the numbers.'),
  actions: z
    .array(
      z.object({
        title: z.string().describe('The change, as a short instruction.'),
        why: z.string().describe('Why it matters for homeowners or businesses, in one or two sentences.'),
        evidence: z.string().describe('The exact numbers from the data that point to this.'),
        steps: z.array(z.string()).min(1).max(4).describe('Concrete steps the team can take this week.'),
        page: z.string().nullable().describe('The existing page path to change, from the pages list, or null.'),
      }),
    )
    .min(1)
    .max(3),
})

export type GrowthAdvice = z.infer<typeof adviceSchema>

const SYSTEM = `You advise the small team behind Hobwell (hobwell.co.uk), a UK service that helps homeowners check businesses before they pay them and get quotes from checked professionals. Its principles: no lead fees for trades, evidence over star ratings, plain honest language, never pressure people, and protect privacy.

You get one week of totals. Recommend the three changes most likely to help more homeowners get a job done well and more good businesses join. Rules:
- Every recommendation must point to specific numbers in the data. Never invent numbers, pages or facts.
- With small numbers (under about 20), say so and favour changes that are cheap and safe to try.
- Prefer improving an existing page from the pages list over creating new ones; if you suggest a new page, set page to null and say what it is.
- Jobs waiting for a business in an area mean that trade needs recruiting there, not more homeowner marketing.
- Searches near page one (positions 8 to 20) are usually won by making the matching page answer that search more fully.
- Pages seen often but rarely clicked need a clearer title and description.
- doorstepRadar shows anonymous doorstep reports. Live warnings are a reason to tell local Trading Standards, Age UK or community groups, never to name or blame a business.
- tradeLetters counts letters to new trade companies whose QR code was scanned. Scans without new trade accounts mean those businesses were interested but didn't finish: suggest the owner follows them up personally.
- visitorSurvey is what visitors said stopped them sending a job. Treat it as the strongest evidence of why, quote it, and never treat "just looking" as a problem to fix.
- Write in British English, briefly, for a non-technical owner.`

export async function growthAdvice(now = new Date()) {
  const data = await growthData(now)
  const { output } = await generateText({
    model: MODEL,
    system: SYSTEM,
    prompt: `This week's data:\n${JSON.stringify(data, null, 2)}`,
    output: Output.object({ schema: adviceSchema }),
  })
  return { data, advice: output }
}

/** Mondays only (UTC). Returns how many staff were emailed, or null when it didn't run. */
export async function sendGrowthAdvice(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1) return null
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  if (!staff.length) return null
  const { data, advice } = await growthAdvice(now)
  const email = staffGrowthAdviceEmail(advice, data.week, link)
  const sent = await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  return sent.filter(Boolean).length
}
