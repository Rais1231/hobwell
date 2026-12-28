import { normaliseNumber } from '@/lib/check/companies-house'
import { matchOnRegister, readSharedPage } from '@/lib/check/shared-page'
import { limited } from '@/lib/rate-limit'

// The "Hobwell Check" app's share target (public/check.webmanifest): a homeowner shares a builder's page (Checkatrade,
// Facebook, Google Maps, their own website) or a message to Hobwell, and lands on the right check. A company number
// opens its check; a web address is read for the company number (/check?site=); a directory listing is read for its
// Schema.org business data (lib/check/shared-page.ts); anything else searches by name.
const NUMBER = /\b(?:company|registration|registered|reg\.?|co\.?)\s*(?:no\.?|number|num\.?)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\b/i
const URL_IN_TEXT = /https?:\/\/[^\s<>"']{4,300}/i
// Directories and social sites show their own company number, not the builder's, so search by the shared name.
const DIRECTORY = /(^|\.)(checkatrade|bark|mybuilder|ratedpeople|trustatrader|yell|facebook|fb|google|goo|instagram|nextdoor|houzz|which)\.[a-z.]+$/i

export const maxDuration = 20

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const title = (params.get('title') ?? '').slice(0, 300)
  const text = (params.get('text') ?? '').slice(0, 2000)
  const shared = (params.get('url') ?? '').slice(0, 500)
  const go = (path: string) => new Response(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } })

  const numbered = NUMBER.exec(`${title} ${text}`)?.[1]
  const number = numbered ? normaliseNumber(numbered) : null
  if (number) return go(`/check/${number}?utm_source=share&utm_medium=app`)
  const url = shared || URL_IN_TEXT.exec(text)?.[0] || ''
  let host = ''
  try {
    host = url ? new URL(url).hostname : ''
  } catch {}
  if (host && !DIRECTORY.test(host)) return go(`/check?site=${encodeURIComponent(url)}&utm_source=share&utm_medium=app`)
  // A directory listing: read the business data it publishes for search engines. Rate-limited per connection, as
  // it fetches a page; on any failure it falls back to searching by the shared name.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (host && !/(^|\.)(facebook|fb|instagram|google|goo)\./i.test(host) && !(await limited(`share-page:${ip}`, 20, 3600))) {
    const biz = await Promise.race([readSharedPage(url), new Promise<null>(resolve => setTimeout(() => resolve(null), 8000))]).catch(() => null)
    if (biz?.number) return go(`/check/${biz.number}?utm_source=share&utm_medium=app`)
    if (biz?.website) return go(`/check?site=${encodeURIComponent(biz.website)}&utm_source=share&utm_medium=app`)
    const matched = biz ? await matchOnRegister(biz).catch(() => null) : null
    if (matched) return go(`/check/${matched}?utm_source=share&utm_medium=app&from=listing`)
    if (biz?.name) return go(`/check?q=${encodeURIComponent(biz.name)}&utm_source=share&utm_medium=app`)
  }
  // A directory page's title is usually "Business Name | Checkatrade": keep the business name.
  const name = (title || text.replace(URL_IN_TEXT, '')).split(/\s[|\-–]\s/)[0].replace(/\s+/g, ' ').trim().slice(0, 80)
  return go(name ? `/check?q=${encodeURIComponent(name)}&utm_source=share&utm_medium=app` : '/check?utm_source=share&utm_medium=app')
}
