import 'server-only'
import { lookup as dnsLookup, type LookupAddress } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import { getProfile, normaliseNumber } from '@/lib/check/companies-house'

// "Paste their website" (/check): finds a UK company's number on its own website, where the law requires it to be
// shown, so the visitor can check the company without knowing its exact registered name.
//
// The server fetches an address a stranger typed, so the fetcher is deliberately narrow:
//   - http(s) on the standard ports only, no credentials in the URL, no IP-literal or internal-looking hosts
//   - every address a hostname resolves to must be public, checked in the socket's own DNS lookup, so a hostname
//     can't pass a check and then resolve somewhere private (DNS rebinding)
//   - at most 3 redirects, each re-checked; 6 seconds and 1.5 MB per page; HTML only
//   - at most 4 pages per lookup, all on the site's own host
//   - nothing from the fetched page is shown back except a company number and the site's name

const TIMEOUT_MS = 6000
const MAX_BYTES = 1_500_000
const MAX_REDIRECTS = 3
const EXTRA_PATHS = ['/contact', '/contact-us', '/about', '/about-us', '/privacy-policy', '/privacy', '/terms']

function isPrivateV4(ip: string) {
  const [a, b] = ip.split('.').map(Number)
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, including cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19))
  )
}

function isPrivateV6(ip: string) {
  const v = ip.toLowerCase()
  if (v === '::' || v === '::1') return true
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v)
  if (mapped) return isPrivateV4(mapped[1])
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v) || v.startsWith('64:ff9b:') || v.startsWith('2001:db8')
}

export const isPublicAddress = (ip: string) => (isIP(ip) === 4 ? !isPrivateV4(ip) : isIP(ip) === 6 ? !isPrivateV6(ip) : false)

/** The DNS lookup the socket itself uses: refuses to connect if any address is private. */
function safeLookup(hostname: string, options: object, callback: (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void) {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, '', 4)
    // IPv4 first: many hosts (and some servers) have no working IPv6 route.
    const list = [...(addresses as LookupAddress[])].sort((a, b) => a.family - b.family)
    if (!list.length || list.some(a => !isPublicAddress(a.address))) return callback(Object.assign(new Error('blocked-address'), { code: 'EBLOCKED' }), '', 4)
    const wantsAll = (options as { all?: boolean }).all
    return wantsAll ? callback(null, list) : callback(null, list[0].address, list[0].family)
  })
}

/** Parses and vets a URL someone typed. Adds https:// if they left it off. */
export function vetUrl(raw: string): URL | null {
  const text = raw.trim().slice(0, 500)
  if (!text) return null
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.username || url.password) return null
  if (url.port && url.port !== '80' && url.port !== '443') return null
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!host.includes('.') || isIP(host.replace(/^\[|\]$/g, '')) || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|hobwell\.co\.uk)$/.test(host)) return null
  return url
}

function fetchOnce(url: URL): Promise<{ status: number; location?: string; type: string; body: string }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    const req = client.get(
      url,
      { lookup: safeLookup as never, timeout: TIMEOUT_MS, headers: { 'User-Agent': 'HobwellCompanyCheck/1.0 (+https://hobwell.co.uk/check)', Accept: 'text/html,application/xhtml+xml' } },
      res => {
        const status = res.statusCode ?? 0
        const type = String(res.headers['content-type'] ?? '')
        if (status >= 300 && status < 400) {
          res.resume()
          return resolve({ status, location: res.headers.location, type, body: '' })
        }
        if (!/text\/html|application\/xhtml/i.test(type)) {
          res.resume()
          return resolve({ status, type, body: '' })
        }
        let size = 0
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > MAX_BYTES) {
            req.destroy()
            return resolve({ status, type, body: Buffer.concat(chunks).toString('utf8') })
          }
          chunks.push(chunk)
        })
        res.on('end', () => resolve({ status, type, body: Buffer.concat(chunks).toString('utf8') }))
        res.on('error', reject)
      },
    )
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', reject)
  })
}

/** Fetches one page, following up to MAX_REDIRECTS redirects, each re-vetted. Null on anything unexpected. */
/** One page through the same narrow fetcher (for a page a homeowner shared: lib/check/shared-page.ts). */
export async function fetchPublicPage(raw: string) {
  const start = vetUrl(raw)
  return start ? fetchPage(start) : null
}

async function fetchPage(start: URL) {
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetchOnce(url).catch(() => null)
    if (!res) return null
    if (res.location) {
      let next: URL
      try {
        next = new URL(res.location, url)
      } catch {
        return null
      }
      const vetted = vetUrl(next.toString())
      if (!vetted) return null
      url = vetted
      continue
    }
    return res.status === 200 && res.body ? { url, html: res.body } : null
  }
  return null
}

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')

// "Company No. 01234567", "Registered in England & Wales No: 1234567", "Company registration number SC123456",
// "Reg. no. 12345678". Never a VAT number (9 digits, and the word VAT before it).
const NUMBER_PATTERNS = [
  /\b(?:company|registration|registered|reg\.?)\s*(?:no\.?|number|num\.?|#)\s*[:.]?\s*((?:SC|NI|OC|SO|NC|R0)?\s?\d{6,8})\b/gi,
  /\bregistered\s+in\s+(?:england(?:\s*(?:&|and)\s*wales)?|wales|scotland|northern\s+ireland)[^.]{0,60}?\b(?:no\.?|number|num\.?)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC|R0)?\s?\d{6,8})\b/gi,
  /\bcompany\s+(?:registration\s+)?(?:no\.?|number)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC|R0)\d{6})\b/gi,
]

export function numbersIn(html: string) {
  const plain = text(html)
  const found = new Set<string>()
  for (const pattern of NUMBER_PATTERNS) {
    for (const m of plain.matchAll(pattern)) {
      const before = plain.slice(Math.max(0, (m.index ?? 0) - 12), m.index ?? 0)
      if (/vat/i.test(before) || /vat/i.test(m[0])) continue
      const n = normaliseNumber(m[1].replace(/\s/g, ''))
      if (n) found.add(n)
    }
  }
  return [...found].slice(0, 5)
}

function siteName(html: string, url: URL) {
  const og = /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']{2,80})["']/i.exec(html)?.[1]
  const title = /<title[^>]*>([^<]{2,120})<\/title>/i.exec(html)?.[1]?.split(/\s[|\-–—:]\s/)[0]
  const clean = (s?: string) => s?.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, '’').replace(/\s+/g, ' ').trim()
  return clean(og) || clean(title) || url.hostname.replace(/^www\./, '')
}

export type SiteLookup =
  | { ok: true; host: string; name: string; companies: { number: string; name: string; status: string | null }[] }
  | { ok: false; reason: 'bad-url' | 'unreachable' }

// Role addresses first: a business inbox rather than a named person's, where the site shows one.
const ROLE = /^(info|enquiries|enquiry|hello|office|contact|sales|admin|bookings|mail|support|accounts|service|quotes)@/i
const EMAIL = /[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,190}\.[A-Z]{2,24}/gi

export type SiteContact = { ok: true; host: string; confirmed: boolean; emails: string[] } | { ok: false; reason: 'bad-url' | 'unreachable' }

/**
 * For staff outreach to a limited company: whether this site shows that company's number (so it's the right
 * business), and the email addresses it publishes on its own domain, role addresses first. Same narrow fetcher and
 * page limit as lookupSite. Addresses on other domains (web designers, Gmail) are left out.
 */
export async function siteContact(raw: string, companyNumber: string): Promise<SiteContact> {
  const start = vetUrl(raw)
  if (!start) return { ok: false, reason: 'bad-url' }
  const home = await fetchPage(new URL('/', start))
  const first = home ?? (start.pathname !== '/' ? await fetchPage(start) : null)
  if (!first) return { ok: false, reason: 'unreachable' }
  const host = first.url.hostname
  const domain = host.replace(/^www\./, '').toLowerCase()
  const pages = [first.html]
  for (const path of EXTRA_PATHS.slice(0, 3)) {
    const page = await fetchPage(new URL(path, first.url))
    if (page && page.url.hostname === host) pages.push(page.html)
  }
  const confirmed = pages.some(html => numbersIn(html).includes(companyNumber))
  const found = new Set<string>()
  for (const html of pages) {
    const decoded = html.replace(/&#64;|&commat;/gi, '@').replace(/%40/g, '@')
    for (const m of decoded.matchAll(EMAIL)) {
      const email = m[0].toLowerCase().replace(/^mailto:/, '')
      const at = email.split('@')[1]
      if (at === domain || at.endsWith(`.${domain}`)) found.add(email)
    }
  }
  const emails = [...found].sort((a, b) => Number(ROLE.test(b)) - Number(ROLE.test(a))).slice(0, 3)
  return { ok: true, host, confirmed, emails }
}

/** Looks for the company number on a site's homepage, then its contact, about and legal pages. */
export async function lookupSite(raw: string): Promise<SiteLookup> {
  const start = vetUrl(raw)
  if (!start) return { ok: false, reason: 'bad-url' }
  const home = await fetchPage(new URL('/', start))
  const first = home ?? (start.pathname !== '/' ? await fetchPage(start) : null)
  if (!first) return { ok: false, reason: 'unreachable' }
  const host = first.url.hostname
  let numbers = numbersIn(first.html)
  for (const path of EXTRA_PATHS) {
    if (numbers.length) break
    const page = await fetchPage(new URL(path, first.url))
    if (page && page.url.hostname === host) numbers = numbersIn(page.html)
  }
  const checked = await Promise.all(
    numbers.slice(0, 3).map(async n => {
      const profile = await getProfile(n).catch(() => null)
      return profile?.ok ? { number: n, name: profile.data.company_name, status: profile.data.company_status ?? null } : null
    }),
  )
  return { ok: true, host, name: siteName(first.html, first.url), companies: checked.filter((c): c is NonNullable<typeof c> => Boolean(c)) }
}
