import 'server-only'
import { lookup, reverse } from 'node:dns/promises'
import { isIP } from 'node:net'
import { clientIp, limited } from '@/lib/rate-limit'

// Search engine crawlers get a higher page limit, but only once they're proved genuine: anyone can send a
// "Googlebot" user agent. The check is the one Google and Bing document: the address's reverse DNS name must be
// theirs, and that name must resolve forward to the same address.
//   https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot
//   https://www.bing.com/webmasters/help/how-to-verify-bingbot-3905dc26

//
// AI search crawlers (ChatGPT, Perplexity) are verified the way their makers document instead: the address must be in
// the IP ranges they publish, fetched at most once a day. Citation by AI assistants depends on them being able to read
// company checks and records, so genuine ones get the same allowance as search engines.
//   https://platform.openai.com/docs/bots   https://docs.perplexity.ai/guides/bots

const CRAWLERS = [
  { name: 'google', agent: /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google/i, host: /\.(googlebot|google)\.com$/i },
  { name: 'bing', agent: /bingbot|BingPreview|adidxbot/i, host: /\.search\.msn\.com$/i },
  { name: 'openai', agent: /OAI-SearchBot|GPTBot|ChatGPT-User/i, ranges: ['https://openai.com/searchbot.json', 'https://openai.com/gptbot.json', 'https://openai.com/chatgpt-user.json'] },
  { name: 'perplexity', agent: /PerplexityBot|Perplexity-User/i, ranges: ['https://www.perplexity.com/perplexitybot.json', 'https://www.perplexity.com/perplexity-user.json'] },
] as const

type CrawlerName = (typeof CRAWLERS)[number]['name']

// Published ranges as [network, prefix length, family], from { prefixes: [{ ipv4Prefix } | { ipv6Prefix }] }.
type Range = [bigint, number, 4 | 6]
const rangeCache = new Map<string, { at: number; ranges: Range[] }>()

function toBig(ip: string): bigint | null {
  if (isIP(ip) === 4) return ip.split('.').reduce((n, part) => (n << BigInt(8)) + BigInt(Number(part)), BigInt(0))
  if (isIP(ip) !== 6) return null
  const [head, tail = ''] = ip.split('::')
  const a = head ? head.split(':') : []
  const b = tail ? tail.split(':') : []
  const groups = ip.includes('::') ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a
  return groups.length === 8 ? groups.reduce((n, g) => (n << BigInt(16)) + BigInt(parseInt(g || '0', 16)), BigInt(0)) : null
}

async function publishedRanges(urls: readonly string[]): Promise<Range[]> {
  const all: Range[] = []
  for (const url of urls) {
    const hit = rangeCache.get(url)
    if (hit && Date.now() - hit.at < CONFIRMED_FOR_MS) {
      all.push(...hit.ranges)
      continue
    }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000), next: { revalidate: 86_400 } })
      const data = (await res.json()) as { prefixes?: { ipv4Prefix?: string; ipv6Prefix?: string }[] }
      const ranges = (data.prefixes ?? []).flatMap((p): Range[] => {
        const cidr = p.ipv4Prefix ?? p.ipv6Prefix
        const [net, bits] = (cidr ?? '').split('/')
        const n = toBig(canonical(net ?? ''))
        return n === null || !bits ? [] : [[n, Number(bits), p.ipv4Prefix ? 4 : 6]]
      })
      rangeCache.set(url, { at: Date.now(), ranges })
      all.push(...ranges)
    } catch {
      // Unreachable list: keep the last good copy, if any, rather than verifying no one.
      if (hit) all.push(...hit.ranges)
    }
  }
  return all
}

function inRanges(ip: string, ranges: Range[]) {
  const n = toBig(ip)
  if (n === null) return false
  const family = isIP(ip) === 4 ? 4 : 6
  const width = family === 4 ? BigInt(32) : BigInt(128)
  return ranges.some(([net, bits, f]) => f === family && n >> (width - BigInt(bits)) === net >> (width - BigInt(bits)))
}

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
  try { ok = 'ranges' in claimed ? inRanges(ip, await publishedRanges(claimed.ranges)) : await confirm(ip, claimed.host) } catch {}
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
