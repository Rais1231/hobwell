import 'server-only'

// IndexNow (indexnow.org): tells Bing, Yandex, Seznam, Naver and the search engines that use their indexes
// (DuckDuckGo, Yahoo, Ecosia, ChatGPT search) that a page has changed, so it's re-crawled in minutes rather than
// weeks. Google doesn't take part; it still reads the sitemap.
//
// The key is public by design: search engines fetch it from /<key>.txt to confirm the site sent the ping.

const KEY = 'ea6214322628870eef2555f9f1589f19'
const HOST = 'hobwell.co.uk'
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const MAX_URLS = 10_000

/**
 * Tells IndexNow these paths ("/check/12345678") have changed. Production only, so previews and branches never
 * announce themselves. Never throws and never waits long: the change that triggered it has already happened.
 */
export async function pingIndexNow(paths: (string | null | undefined)[]) {
  if (process.env.VERCEL_ENV !== 'production') return false
  const urls = [...new Set(paths.filter((p): p is string => typeof p === 'string' && p.startsWith('/')))].map(p => `https://${HOST}${p}`)
  if (!urls.length) return false
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, MAX_URLS) }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok && res.status !== 202) console.warn('[indexnow] ping returned', res.status)
    return res.ok
  } catch (error) {
    console.warn('[indexnow] ping failed:', error instanceof Error ? error.message : error)
    return false
  }
}

/**
 * Mondays: sends every page in the sitemap, so pages added or changed by the week's deploys reach Bing (and ChatGPT
 * search, Copilot and DuckDuckGo, which use it) without waiting to be found. Production only, like pingIndexNow.
 */
export async function resubmitSitemap(now = new Date()) {
  if (now.getUTCDay() !== 1 || process.env.VERCEL_ENV !== 'production') return null
  const { default: sitemap } = await import('@/app/sitemap')
  const paths = (await sitemap()).map(entry => {
    try {
      const url = new URL(entry.url)
      return url.hostname === HOST ? url.pathname : null
    } catch {
      return null
    }
  })
  return (await pingIndexNow(paths)) ? paths.filter(Boolean).length : 0
}
