import 'server-only'
import { lookup, reverse } from 'node:dns/promises'
import { isIP } from 'node:net'
import { clientIp, limited } from '@/lib/rate-limit'

// Search engine crawlers get a higher page limit, but only once they're proved genuine: anyone can send a
// "Googlebot" user agent. The check is the one Google and Bing document: the address's reverse DNS name must be
// theirs, and that name must resolve forward to the same address.
//   https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot
//   https://www.bing.com/webmasters/help/how-to-verify-bingbot-3905dc26

const CRAWLERS = [
  { name: 'google', agent: /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google/i, host: /\.(googlebot|google)\.com$/i },
  { name: 'bing', agent: /bingbot|BingPreview|adidxbot/i, host: /\.search\.msn\.com$/i },
] as const

type CrawlerName = (typeof CRAWLERS)[number]['name']

const DNS_TIMEOUT_MS = 1500
const CONFIRMED_FOR_MS = 24 * 60 * 60_000
const REJECTED_FOR_MS = 60 * 60_000
const verified = new Map<string, { crawler: CrawlerName | null; until: number }>()

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('dns timeout')), ms))])

/** One spelling per address, so "2001:4860::1" and its longer forms compare equal, and IPv4-mapped IPv6 becomes IPv4. */
function canonical(ip: string) {
  const plain = ip.replace(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i, '$1')
  if (isIP(plain) !== 6) return plain
  try { return new URL(`http://[${plain}]`).hostname.slice(1, -1).toLowerCase() } catch { return plain.toLowerCase() }
}

async function confirm(ip: string, host: RegExp) {
  const names = await withTimeout(reverse(ip), DNS_TIMEOUT_MS)
  for (const name of names.filter(n => host.test(n))) {
    const addresses = await withTimeout(lookup(name, { all: true }), DNS_TIMEOUT_MS)
    if (addresses.some(a => canonical(a.address) === ip)) return true
  }
  return false
}

/**
 * The crawler this request genuinely comes from, or null. Only requests whose user agent claims to be a search
 * crawler are looked up, and each address is checked once a day (once an hour if it failed), so ordinary
 * visitors never wait on DNS.
 */
export async function verifiedCrawler(req: Request): Promise<CrawlerName | null> {
  const claimed = CRAWLERS.find(c => c.agent.test(req.headers.get('user-agent') ?? ''))
  if (!claimed) return null
  const ip = canonical(clientIp(req))
  if (!isIP(ip)) return null
  const key = `${claimed.name}:${ip}`
  const now = Date.now()
  const known = verified.get(key)
  if (known && known.until > now) return known.crawler

  let ok = false
  try { ok = await confirm(ip, claimed.host) } catch {}
  if (verified.size > 10_000) verified.clear()
  verified.set(key, { crawler: ok ? claimed.name : null, until: now + (ok ? CONFIRMED_FOR_MS : REJECTED_FOR_MS) })
  if (!ok) console.warn(`[crawler] ${claimed.name} user agent from ${ip} didn't verify; normal limits apply`)
  return ok ? claimed.name : null
}

/**
 * The page limit for public pages that cost an upstream lookup (company checks, business records): `max` per
 * address for people, and for verified crawlers a higher per-address ceiling plus a shared one across all crawler
 * traffic, so a fast crawl can't use up the Companies House allowance that visitors rely on.
 */
export async function pageLimited(req: Request, scope: string, max: number) {
  const crawler = await verifiedCrawler(req)
  if (!crawler) return limited(`${scope}:${clientIp(req)}`, max)
  return (await limited(`${scope}-crawler-all`, 1200)) || limited(`${scope}-crawler:${crawler}:${canonical(clientIp(req))}`, 600)
}
