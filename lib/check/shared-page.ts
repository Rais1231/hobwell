import 'server-only'
import { normaliseNumber, searchCompanies } from '@/lib/check/companies-house'
import { fetchPublicPage } from '@/lib/check/site-lookup'

// A page a homeowner shared to Hobwell (a Checkatrade or Bark listing, a builder's own site): its Schema.org business
// data, the machine-readable details sites publish for search engines. Only the one page they shared is fetched, at
// their request and through the same narrow fetcher as "paste their website" (public addresses only, size and time
// limits), and nothing from it is kept. It's read for: a company number, the business's own website, and its name
// and postcode to find it on Companies House.

export type SharedBusiness = { name: string | null; postcode: string | null; telephone: string | null; number: string | null; website: string | null }

const BUSINESS = /LocalBusiness|Organization|Organisation|Contractor|Plumber|Electrician|HVACBusiness|HomeAndConstructionBusiness|RoofingContractor|GeneralContractor|HousePainter|Locksmith|MovingCompany|ProfessionalService/i
const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i

type Node = Record<string, unknown>

function nodes(value: unknown, out: Node[] = [], depth = 0): Node[] {
  if (depth > 6 || !value || typeof value !== 'object') return out
  if (Array.isArray(value)) {
    for (const v of value.slice(0, 50)) nodes(v, out, depth + 1)
    return out
  }
  const node = value as Node
  out.push(node)
  for (const key of ['@graph', 'mainEntity', 'about', 'provider', 'publisher', 'author', 'itemListElement', 'item']) nodes(node[key], out, depth + 1)
  return out
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : Array.isArray(v) && typeof v[0] === 'string' ? String(v[0]).trim() : '')
const types = (n: Node) => (Array.isArray(n['@type']) ? (n['@type'] as unknown[]).map(String) : [String(n['@type'] ?? '')]).join(' ')

export function businessFromHtml(html: string, pageHost: string): SharedBusiness | null {
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].slice(0, 20)
  const found: Node[] = []
  for (const [, body] of blocks) {
    try {
      nodes(JSON.parse(body.trim()), found)
    } catch {}
  }
  const biz = found.find(n => BUSINESS.test(types(n)) && str(n.name))
  if (!biz) return null
  const address = (Array.isArray(biz.address) ? biz.address[0] : biz.address) as Node | string | undefined
  const addressText = typeof address === 'string' ? address : address ? [str(address.streetAddress), str(address.addressLocality), str(address.postalCode)].join(' ') : ''
  const postcodeMatch = POSTCODE.exec(typeof address === 'object' && address ? str(address.postalCode) || addressText : addressText)
  // A company number can sit in identifier, taxID, or a "Company No." line in the description.
  const idText = [str(biz.identifier), str((biz.identifier as Node | undefined)?.value), str(biz.taxID), str(biz.leiCode), str(biz.description)].join(' ')
  const numberMatch = /\b(?:company|registration|reg\.?)\s*(?:no\.?|number)?\s*[:.]?\s*((?:SC|NI|OC)?\d{6,8})\b/i.exec(idText)
  // The business's own site: a url or sameAs on another host than the directory itself.
  const links = [str(biz.url), ...(Array.isArray(biz.sameAs) ? (biz.sameAs as unknown[]).map(str) : [str(biz.sameAs)])].filter(Boolean)
  const own = links.find(l => {
    try {
      const h = new URL(l).hostname.replace(/^www\./, '')
      return h !== pageHost.replace(/^www\./, '') && !/facebook|instagram|twitter|x\.com|linkedin|youtube|tiktok|google|yell|checkatrade|bark|mybuilder|ratedpeople|trustatrader|houzz/i.test(h)
    } catch {
      return false
    }
  })
  return {
    name: str(biz.name).slice(0, 120) || null,
    postcode: postcodeMatch ? `${postcodeMatch[1].toUpperCase()} ${postcodeMatch[2].toUpperCase()}` : null,
    telephone: str(biz.telephone).slice(0, 30) || null,
    number: numberMatch ? normaliseNumber(numberMatch[1]) : null,
    website: own ?? null,
  }
}

export async function readSharedPage(url: string): Promise<SharedBusiness | null> {
  const page = await fetchPublicPage(url).catch(() => null)
  return page ? businessFromHtml(page.html, page.url.hostname) : null
}

/** A Companies House match for a shared business: same name, registered office in the same postcode district. */
export async function matchOnRegister(b: SharedBusiness): Promise<string | null> {
  if (!b.name) return null
  const search = await searchCompanies(b.name).catch(() => null)
  if (!search?.ok) return null
  const district = b.postcode?.split(' ')[0] ?? null
  const clean = (s: string) => s.toLowerCase().replace(/\b(ltd|limited)\b|[^a-z0-9]/g, '')
  const live = search.data.filter(h => h.company_status === 'active')
  const sameName = live.filter(h => clean(h.title) === clean(b.name!))
  const inDistrict = (h: (typeof live)[number]) => Boolean(district && new RegExp(`\\b${district}\\s*\\d[A-Z]{2}\\b`, 'i').test(h.address_snippet ?? ''))
  // Only the exact registered name counts. A listing that calls itself "… Ltd" or "… Limited" and matches one live
  // company's name exactly is that company (no two live companies share a name), wherever its registered office is:
  // often an accountant's address, not where it trades. A name without "Ltd" may be a sole trader with a similar
  // name, so it also needs the registered office in the listing's district. Anything else goes to the search.
  const claimsLimited = /\b(ltd|limited)\b/i.test(b.name)
  const pick = claimsLimited && sameName.length === 1 ? sameName[0] : sameName.find(inDistrict)
  return pick?.company_number ?? null
}
