import 'server-only'
import { createSign } from 'node:crypto'
import { bingSummary } from '@/lib/bing-webmaster'
import { outreachList } from '@/lib/trade-outreach'
import { sendEmail } from '@/lib/email'
import { staffSearchReportEmail } from '@/lib/email-templates'

// The weekly Search Console report for the Hobwell team (run from the daily cron, on Mondays). Two lists from the
// last 28 days: searches close to page one (positions 8 to 20 with real impressions), where a better page could
// win the click, and pages already near the top that few people click, where the title or description needs work.
//
// Signs in to Google either way, OAuth first:
//   - OAuth: GSC_CLIENT_ID, GSC_CLIENT_SECRET and GSC_REFRESH_TOKEN, for a Google account with access to the
//     property (scope webmasters.readonly). The Google Cloud project needs the Search Console API enabled.
//   - A service account: GSC_SERVICE_ACCOUNT_JSON, with its email added as a user on the property.
// The property is found from the account's own list (domain property first, then https://hobwell.co.uk/), or set
// GSC_SITE_URL. With neither sign-in set, it does nothing.

export type SearchRow = { query: string; page: string; clicks: number; impressions: number; ctr: number; position: number }

const b64url = (input: string | Buffer) => Buffer.from(input).toString('base64url')

const oauth = () => {
  const id = process.env.GSC_CLIENT_ID?.trim(), secret = process.env.GSC_CLIENT_SECRET?.trim(), refresh = process.env.GSC_REFRESH_TOKEN?.trim()
  return id && secret && refresh ? { id, secret, refresh } : null
}
export const searchConsoleConfigured = () => Boolean(oauth() || process.env.GSC_SERVICE_ACCOUNT_JSON)

async function oauthToken(creds: { id: string; secret: string; refresh: string }) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: creds.id, client_secret: creds.secret, refresh_token: creds.refresh }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`token ${res.status} ${((await res.json().catch(() => ({}))) as { error?: string }).error ?? ''}`.trim())
  return ((await res.json()) as { access_token: string }).access_token
}

async function token() {
  const creds = oauth()
  if (creds) return oauthToken(creds)
  return serviceAccountToken(JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON as string) as { client_email: string; private_key: string })
}

async function googleError(res: Response, what: string) {
  const message = ((await res.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message
  return new Error(`${what} ${res.status}${message ? `: ${message.slice(0, 200)}` : ''}`)
}

/** The hobwell.co.uk property this account can read, preferring the whole-domain property. */
async function siteFor(accessToken: string) {
  if (process.env.GSC_SITE_URL) return process.env.GSC_SITE_URL
  const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw await googleError(res, 'sites')
  const sites = (((await res.json()) as { siteEntry?: { siteUrl: string; permissionLevel: string }[] }).siteEntry ?? []).filter(s => s.permissionLevel !== 'siteUnverifiedUser').map(s => s.siteUrl)
  const site = ['sc-domain:hobwell.co.uk', 'https://hobwell.co.uk/', 'https://www.hobwell.co.uk/'].find(s => sites.includes(s))
  if (!site) throw new Error(`no hobwell.co.uk property on this account (it can see: ${sites.join(', ') || 'none'})`)
  return site
}

async function serviceAccountToken(key: { client_email: string; private_key: string }) {
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))}`
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(signature)}` }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`token ${res.status}`)
  return ((await res.json()) as { access_token: string }).access_token
}

export async function searchRows(): Promise<SearchRow[] | null> {
  if (!searchConsoleConfigured()) return null
  const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)
  const accessToken = await token()
  const site = await siteFor(accessToken)
  // The last 28 days including Google's newest (not yet final) data, so a young site's first searches show up.
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: day(28), endDate: day(0), dimensions: ['query', 'page'], rowLimit: 5000, dataState: 'all' }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw await googleError(res, 'search analytics')
  const data = (await res.json()) as { rows?: { keys: [string, string]; clicks: number; impressions: number; ctr: number; position: number }[] }
  return (data.rows ?? []).map(r => ({ query: r.keys[0], page: r.keys[1], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }))
}

export type WeekTotals = { from: string; to: string; clicks: number; impressions: number; position: number | null }

/**
 * The latest 7 days Google has data for against the 7 before. Search Console runs 2 to 3 days behind, so the
 * weeks end on its newest day rather than today.
 */
export async function weekOnWeek(): Promise<{ thisWeek: WeekTotals; lastWeek: WeekTotals } | null> {
  if (!searchConsoleConfigured()) return null
  const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)
  const accessToken = await token()
  const site = await siteFor(accessToken)
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: day(21), endDate: day(0), dimensions: ['date'], rowLimit: 100, dataState: 'all' }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw await googleError(res, 'search analytics by date')
  const rows = ((await res.json()) as { rows?: { keys: [string]; clicks: number; impressions: number; position: number }[] }).rows ?? []
  if (!rows.length) return null
  const latest = rows.map(r => r.keys[0]).sort().at(-1) as string
  const back = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10)
  const week = (from: string, to: string): WeekTotals => {
    const days = rows.filter(r => r.keys[0] >= from && r.keys[0] <= to)
    const impressions = days.reduce((n, r) => n + r.impressions, 0)
    return { from, to, clicks: days.reduce((n, r) => n + r.clicks, 0), impressions, position: impressions ? days.reduce((n, r) => n + r.position * r.impressions, 0) / impressions : null }
  }
  return { thisWeek: week(back(latest, 6), latest), lastWeek: week(back(latest, 13), back(latest, 7)) }
}

export type BrokenPage = { page: string; impressions: number; status: number; to: string | null }

/**
 * Pages Google showed in the last 28 days that don't load for the people who click them: errors, and temporary
 * redirects (often an old address bounced to an index page). Permanent redirects are fine, as Google follows them.
 * Only this site's own addresses are fetched.
 */
export async function brokenPages(rows: SearchRow[], host = 'hobwell.co.uk'): Promise<BrokenPage[]> {
  const byPage = new Map<string, number>()
  for (const r of rows) byPage.set(r.page, (byPage.get(r.page) ?? 0) + r.impressions)
  const pages = [...byPage]
    .filter(([page]) => {
      try {
        const h = new URL(page).hostname
        return h === host || h === `www.${host}`
      } catch {
        return false
      }
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, 80)
  const broken: BrokenPage[] = []
  for (let i = 0; i < pages.length; i += 8) {
    await Promise.all(
      pages.slice(i, i + 8).map(async ([page, impressions]) => {
        try {
          const res = await fetch(page, { method: 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(8000) })
          if (res.status < 300 || res.status === 301 || res.status === 308) return
          broken.push({ page, impressions, status: res.status, to: res.headers.get('location') })
        } catch {
          broken.push({ page, impressions, status: 0, to: null })
        }
      }),
    )
  }
  return broken.sort((a, b) => b.impressions - a.impressions)
}

// Searches by people, not SEO tools (site:, intitle: and similar), and not for Hobwell itself (already first).
const isCustomerSearch = (query: string) => !/\b(?:site|intitle|inurl|intext|related|cache):/i.test(query) && !/\bhobwell\b/i.test(query)

export function opportunities(rows: SearchRow[]) {
  const searches = rows.filter(r => isCustomerSearch(r.query))
  // Minimums grow with the site: a young site's first searches have a handful of impressions each.
  const total = rows.reduce((n, r) => n + r.impressions, 0)
  const scale = total < 2_000 ? 0.1 : total < 20_000 ? 0.4 : 1
  const nearPageOne = searches.filter(r => r.position >= 8 && r.position <= 20 && r.impressions >= Math.max(1, Math.round(20 * scale))).sort((a, b) => b.impressions - a.impressions).slice(0, 12)
  const lowClicks = searches.filter(r => r.position < 8 && r.impressions >= Math.max(5, Math.round(50 * scale)) && r.ctr < 0.02).sort((a, b) => b.impressions - a.impressions).slice(0, 8)
  // The searches the site is starting to appear for, each with the page Google shows for it.
  const byQuery = new Map<string, SearchRow>()
  for (const r of searches) {
    const seen = byQuery.get(r.query)
    if (!seen) byQuery.set(r.query, { ...r })
    else {
      const best = seen.impressions >= r.impressions ? seen : r
      byQuery.set(r.query, { ...best, impressions: seen.impressions + r.impressions, clicks: seen.clicks + r.clicks })
    }
  }
  const appearing = [...byQuery.values()].sort((a, b) => b.impressions - a.impressions || a.position - b.position).slice(0, 15)
  return { nearPageOne, lowClicks, appearing, progress: progress(rows, searches, [...byQuery.values()]) }
}

const COMPANY_PAGE = /\/check\/[0-9A-Z]{8}(?:$|[?#])/

/**
 * Whether Google is starting to trust the site, and whether the indexed company pages (/check/<number>) earn
 * their place. Those pages are most of the sitemap, so they're grown one town at a time (lib/towns.ts), and only
 * when Google actually shows them.
 */
function progress(rows: SearchRow[], searches: SearchRow[], queries: SearchRow[]) {
  const company = rows.filter(r => COMPANY_PAGE.test(r.page))
  return {
    customerClicks: searches.reduce((n, r) => n + r.clicks, 0),
    top20: queries.filter(r => r.position <= 20).length,
    top50: queries.filter(r => r.position <= 50).length,
    companyPagesSeen: new Set(company.map(r => r.page)).size,
    companyImpressions: company.reduce((n, r) => n + r.impressions, 0),
    companyClicks: company.reduce((n, r) => n + r.clicks, 0),
  }
}

export type SearchProgress = ReturnType<typeof progress>

/** The rule for the indexed company pages, decided from the last 28 days. */
export function companyPagesAdvice(p: SearchProgress, now = new Date()) {
  if (p.companyPagesSeen >= 25) return 'Google is showing company pages. Add the next town to the indexed set: Aylesbury (curatedCompanies in lib/towns.ts).'
  if (now >= new Date('2027-02-01T00:00:00Z') && p.companyPagesSeen < 10) return 'Company pages still barely appear. Trim the indexed set back to High Wycombe (remove curatedCompanies from Marlow, Beaconsfield and Amersham in lib/towns.ts).'
  return 'Keep the indexed company pages as they are and don’t add towns yet. Add Aylesbury once 25 or more appear in a month; trim back to High Wycombe if fewer than 10 do by the end of January 2027.'
}

/** Mondays only (UTC). Returns how many staff were emailed, or null when it didn't run. */
export async function sendSearchReport(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1 || !searchConsoleConfigured()) return null
  const rows = await searchRows()
  if (!rows) return null
  const report = opportunities(rows)
  // Extras: the email still goes without them if either fails.
  const [weeks, broken, bing] = await Promise.all([
    weekOnWeek().catch(error => {
      console.warn('[search] week-on-week failed:', error instanceof Error ? error.message : error)
      return null
    }),
    brokenPages(rows).catch(error => {
      console.warn('[search] page check failed:', error instanceof Error ? error.message : error)
      return null
    }),
    bingSummary().catch(error => {
      console.warn('[search] Bing failed:', error instanceof Error ? error.message : error)
      return null
    }),
  ])
  const outreach = await outreachList().catch(() => null)
  const weekEnd = outreach ? new Date(Date.parse(`${outreach.today}T12:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10) : ''
  const callBacks = outreach
    ? outreach.items
        .filter(i => i.callBackOn && !i.joinedAt && i.status !== 'not-interested' && i.callBackOn <= weekEnd)
        .sort((a, b) => (a.callBackOn as string).localeCompare(b.callBackOn as string))
        .map(i => ({ name: i.name, on: i.callBackOn as string, overdue: (i.callBackOn as string) < outreach.today, note: i.note }))
    : null
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  const email = staffSearchReportEmail({ ...report, weeks, broken, bing, callBacks, outreachCounts: outreach?.counts ?? null, companyAdvice: companyPagesAdvice(report.progress, now), totalClicks: rows.reduce((n, r) => n + r.clicks, 0), totalImpressions: rows.reduce((n, r) => n + r.impressions, 0) }, link)
  const sent = await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  return sent.filter(Boolean).length
}
