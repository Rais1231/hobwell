import 'server-only'
import { createSign } from 'node:crypto'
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
  // Search Console data lags by about 3 days.
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: day(31), endDate: day(3), dimensions: ['query', 'page'], rowLimit: 2000 }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw await googleError(res, 'search analytics')
  const data = (await res.json()) as { rows?: { keys: [string, string]; clicks: number; impressions: number; ctr: number; position: number }[] }
  return (data.rows ?? []).map(r => ({ query: r.keys[0], page: r.keys[1], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }))
}

export function opportunities(rows: SearchRow[]) {
  const nearPageOne = rows.filter(r => r.position >= 8 && r.position <= 20 && r.impressions >= 20).sort((a, b) => b.impressions - a.impressions).slice(0, 12)
  const lowClicks = rows.filter(r => r.position < 8 && r.impressions >= 50 && r.ctr < 0.02).sort((a, b) => b.impressions - a.impressions).slice(0, 8)
  return { nearPageOne, lowClicks }
}

/** Mondays only (UTC). Returns how many staff were emailed, or null when it didn't run. */
export async function sendSearchReport(link: (path: string) => string, now = new Date()) {
  if (now.getUTCDay() !== 1 || !searchConsoleConfigured()) return null
  const rows = await searchRows()
  if (!rows) return null
  const report = opportunities(rows)
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  const email = staffSearchReportEmail({ ...report, totalClicks: rows.reduce((n, r) => n + r.clicks, 0), totalImpressions: rows.reduce((n, r) => n + r.impressions, 0) }, link)
  const sent = await Promise.all(staff.map(to => sendEmail({ to, ...email })))
  return sent.filter(Boolean).length
}
