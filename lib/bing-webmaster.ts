import 'server-only'

// Bing Webmaster Tools, read with the API key from Bing Webmaster Tools → Settings → API access.
// Used by the Monday search email (lib/search-console.ts) alongside Google.

const API = 'https://ssl.bing.com/webmaster/api.svc/json/'
const SITE = 'https://hobwell.co.uk/'
const DAY = 86_400_000

export const bingConfigured = () => Boolean(process.env.BING_WEBMASTER_API_KEY?.trim())

async function call<T>(method: string, params: Record<string, string> = {}): Promise<T> {
  const query = new URLSearchParams({ ...params, apikey: process.env.BING_WEBMASTER_API_KEY?.trim() ?? '' })
  const res = await fetch(`${API}${method}?${query}`, { headers: { 'Content-Type': 'application/json; charset=utf-8' }, cache: 'no-store', signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`Bing ${method} failed: ${res.status}`)
  return ((await res.json()) as { d: T }).d
}

// Bing sends dates as "/Date(1766707200000)/" (or with a time zone offset after the number).
const time = (value: string) => Number(/Date\((-?\d+)/.exec(value)?.[1] ?? Number.NaN)
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export type BingWeek = { from: string; to: string; clicks: number; impressions: number }
export type BingSummary = {
  thisWeek: BingWeek | null
  lastWeek: BingWeek | null
  sitemap: { status: string; urls: number; lastRead: string | null } | null
  topSearches: { query: string; impressions: number; clicks: number; position: number | null }[]
}

export async function bingSummary(): Promise<BingSummary | null> {
  if (!bingConfigured()) return null
  const [traffic, feeds, queries] = await Promise.all([
    call<{ Date: string; Clicks: number; Impressions: number }[]>('GetRankAndTrafficStats', { siteUrl: SITE }),
    call<{ Url: string; Status: string; UrlCount: number; LastCrawled: string }[]>('GetFeeds', { siteUrl: SITE }).catch(() => []),
    call<{ Date: string; Query: string; Impressions: number; Clicks: number; AvgImpressionPosition: number }[]>('GetQueryStats', { siteUrl: SITE }).catch(() => []),
  ])

  const days = (traffic ?? []).map(r => ({ at: time(r.Date), clicks: r.Clicks, impressions: r.Impressions })).filter(r => Number.isFinite(r.at))
  const latest = days.length ? Math.max(...days.map(d => d.at)) : null
  const week = (endsAt: number): BingWeek => {
    const inWeek = days.filter(d => d.at > endsAt - 7 * DAY && d.at <= endsAt)
    return { from: isoDay(endsAt - 6 * DAY), to: isoDay(endsAt), clicks: inWeek.reduce((n, d) => n + d.clicks, 0), impressions: inWeek.reduce((n, d) => n + d.impressions, 0) }
  }

  const feed = (feeds ?? []).find(f => f.Url.endsWith('/sitemap.xml')) ?? feeds?.[0]
  const lastRead = feed ? time(feed.LastCrawled) : Number.NaN

  const recent = latest === null ? queries ?? [] : (queries ?? []).filter(q => time(q.Date) > latest - 28 * DAY)
  const byQuery = new Map<string, { impressions: number; clicks: number; weighted: number }>()
  for (const q of recent) {
    const seen = byQuery.get(q.Query) ?? { impressions: 0, clicks: 0, weighted: 0 }
    byQuery.set(q.Query, { impressions: seen.impressions + q.Impressions, clicks: seen.clicks + q.Clicks, weighted: seen.weighted + q.AvgImpressionPosition * q.Impressions })
  }
  const topSearches = [...byQuery]
    .map(([query, s]) => ({ query, impressions: s.impressions, clicks: s.clicks, position: s.impressions ? s.weighted / s.impressions : null }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 8)

  return {
    thisWeek: latest === null ? null : week(latest),
    lastWeek: latest === null ? null : week(latest - 7 * DAY),
    sitemap: feed ? { status: feed.Status, urls: feed.UrlCount, lastRead: Number.isFinite(lastRead) && lastRead > 0 ? isoDay(lastRead) : null } : null,
    topSearches,
  }
}
