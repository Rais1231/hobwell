import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getProfile, normaliseNumber, STATUS_LABEL } from '@/lib/check/companies-house'
import { openTrades } from '@/lib/open-standard'

// Server side of "Is this quote fair?". Prices come from public/hobwell/quote-jobs.js, the one list the /tools
// checker, the homepage form and company pages share, and the verdict rules match /tools exactly, so every
// version of the checker gives the same answer.
//
// The ranges are typical UK prices from published trade price guides, so results always say "typical UK range",
// never a local average. Nothing is stored: the job and price live only in the shareable link.

/** `source` is the cost guide a bigger job's range comes from, shown with the result. */
export type QuoteJob = { name: string; slug: string; low: number; high: number; trade: string; source: string | null }

/** A job's address part, as in /cost/<slug> and ?job=<slug>. */
export const jobSlug = (name: string) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

let jobs: Promise<QuoteJob[]> | null = null
export function quoteJobs() {
  jobs ??= readFile(path.join(process.cwd(), 'public/hobwell/quote-jobs.js'), 'utf8')
    .then(text =>
      [...text.matchAll(/\['([^']+)',\s*(\d+),\s*(\d+),\s*'([a-z]+)'(?:,\s*'(https:\/\/[^']+)')?\]/g)].map(m => ({
        name: m[1],
        slug: jobSlug(m[1]),
        low: Number(m[2]),
        high: Number(m[3]),
        trade: m[4],
        source: m[5] ?? null,
      })),
    )
    .catch(() => [])
  return jobs
}

export type QuoteCheck = {
  job: QuoteJob
  price: number
  london: boolean
  urgent: boolean
  low: number
  high: number
  verdict: string
  headline: string
  detail: string
  /** e.g. "33% above the top of the typical UK range"; null when within it. */
  gap: string | null
  tone: 'good' | 'fair' | 'high' | 'low'
  questions: string[]
  /** The homeowner's postcode district, if they gave it (never a full postcode). */
  area: string | null
  /** Verified facts about the quoting company, if they added its number. Never its name or number. */
  company: (CompanyFacts & { label: string }) | null
  coToken: string | null
}

const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

/** Reads ?job=&price=&london=&urgent= (job by slug or exact name). Null if there's nothing valid to check. */
export async function checkFromParams(params: URLSearchParams): Promise<QuoteCheck | null> {
  const list = await quoteJobs()
  const wanted = (params.get('job') ?? '').slice(0, 80)
  const job = list.find(j => j.slug === wanted || j.name === wanted)
  const price = Number((params.get('price') ?? '').replace(/[£,\s]/g, ''))
  if (!job || !Number.isFinite(price) || price < 1 || price > 100_000) return null
  const london = params.get('london') === '1' || params.get('london') === 'on'
  const urgent = params.get('urgent') === '1' || params.get('urgent') === 'on'

  // Same adjustments and rounding as /tools.
  let factor = london ? 1.2 : 1
  if (urgent) factor *= 1.5
  const low = Math.round((job.low * factor) / 5) * 5
  const high = Math.round((job.high * factor) / 5) * 5
  const p = Math.round(price)

  // Same thresholds and wording as verdictFor in /tools.
  const [verdict, detail, tone]: [string, string, QuoteCheck['tone']] =
    p < low * 0.7
      ? ['Unusually low', 'Well below the usual range. Check what’s excluded: parts, VAT, call-out or disposal. Very low prices can be a way in for extra charges later.', 'low']
      : p < low
        ? ['A good price', 'Below the usual range. Worth confirming exactly what’s included before you agree.', 'good']
        : p <= high
          ? ['Fair', 'Right in the usual range for this job.', 'fair']
          : p <= high * 1.3
            ? ['On the high side', 'Above the usual range. It may be justified by access, parts or timing, so ask what’s driving the price.', 'high']
            : ['High: ask why', 'Well above the usual range. Ask for an itemised quote, and get a second one before you agree.', 'high']
  const headline = verdict === 'Fair' ? `${money(p)} looks fair` : verdict === 'High: ask why' ? `${money(p)} is high. Ask why` : `${money(p)} is ${verdict.toLowerCase()}`
  // From twice the top of the range, "about 23 times" reads better than "2233% above" (D-026, D-059).
  const times = p / high
  const timesText = times < 10 ? (Math.round(times * 10) / 10).toString() : Math.round(times).toString()
  const gap = p > high
    ? times >= 2 ? `about ${timesText} times the top of the typical UK range` : `${Math.round((times - 1) * 100)}% above the top of the typical UK range`
    : p < low ? `${Math.round(((low - p) / low) * 100)}% below the bottom of the typical UK range` : null

  const questions = ['Does the price include parts, labour and VAT?', 'Is there a call-out, minimum or disposal charge?', 'How long is the work guaranteed for, and is that in writing?', 'When can you start, and how long will it take?']
  if (job.trade === 'heating') questions.push('Can I see your Gas Safe ID card? (Required for any work on a gas boiler.)')
  if (job.trade === 'electrical') questions.push('Are you registered with a scheme such as NICEIC or NAPIT, and will I get a certificate?')
  if (job.trade === 'glazing') questions.push('Are you FENSA or CERTASS registered, so I get a certificate for replacement windows and doors?')
  if (p > high) questions.unshift('Could you itemise the quote so I can see what’s driving the price?')
  if (p < low * 0.7) questions.unshift('Is anything not included that might be added later?')

  const areaParam = (params.get('area') ?? '').toUpperCase().replace(/\s+/g, '').slice(0, 5)
  const area = DISTRICT.test(areaParam) ? areaParam : null
  const coToken = (params.get('co') ?? '').slice(0, 120)
  const company = coToken ? readCompanyToken(coToken) : null

  return { job, price: p, london, urgent, low, high, verdict, headline, detail, gap, tone, questions, area, company, coToken: company ? coToken : null }
}

/** The canonical shareable link for a result. Carries the signed company facts, never the company number. */
export const resultQuery = (c: QuoteCheck) => {
  const q = new URLSearchParams({ job: c.job.slug, price: String(c.price) })
  if (c.london) q.set('london', '1')
  if (c.urgent) q.set('urgent', '1')
  if (c.area) q.set('area', c.area)
  if (c.coToken) q.set('co', c.coToken)
  return q.toString()
}

// ---------- The quoting company, shared without naming it ----------
//
// A homeowner can add the company number from their quote. The number is looked up once on Companies House and
// never put in the shareable link, since anyone could use it to find the business. Instead the link carries a
// short code with just the facts (status, company type, years trading, whether Hobwell has checked it), signed
// with a key derived from the site's secret, so the facts on a shared card can't be edited or invented.

const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const KIND: Record<string, string> = { ltd: 'L', plc: 'P', llp: 'LLP', 'private-limited-guarant-nsc': 'L', 'private-limited-guarant-nsc-limited-exemption': 'L' }
const KIND_LABEL: Record<string, string> = { L: 'Ltd', P: 'plc', LLP: 'LLP', C: 'company' }

export type CompanyFacts = { status: string; active: boolean; kind: string; years: number | null; checked: boolean }

function signingKey() {
  const secret = process.env.BETTER_AUTH_SECRET
  return secret ? createHmac('sha256', secret).update('hobwell:quote-check-company').digest() : null
}
const sign = (key: Buffer, payload: string) => createHmac('sha256', key).update(payload).digest('base64url').slice(0, 22)

/** Looks up a company number and returns the signed facts code, or null if it isn't a real company. */
export async function companyToken(rawNumber: string): Promise<string | null> {
  const key = signingKey()
  const number = normaliseNumber(rawNumber.slice(0, 20))
  if (!key || !number) return null
  const profile = await getProfile(number).catch(() => null)
  if (!profile?.ok) return null
  const status = (profile.data.company_status ?? 'unknown').replace(/[^a-z-]/g, '').slice(0, 30) || 'unknown'
  const kind = KIND[profile.data.type ?? ''] ?? 'C'
  const incorporated = profile.data.date_of_creation
  const years = incorporated ? Math.max(0, Math.floor((Date.now() - Date.parse(`${incorporated}T00:00:00Z`)) / (365.25 * 86_400_000))) : null
  const checked = (await openTrades()).some(t => t.companyNumber === number)
  const payload = [status, kind, years ?? '', checked ? 1 : 0].join('.')
  return `${payload}.${sign(key, payload)}`
}

/** Verifies a facts code from a link. Anything edited or made up is ignored. */
function readCompanyToken(token: string): (CompanyFacts & { label: string }) | null {
  const key = signingKey()
  const parts = token.split('.')
  if (!key || parts.length !== 5) return null
  const [status, kind, years, checked, signature] = parts
  const expected = Buffer.from(sign(key, parts.slice(0, 4).join('.')))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (!/^[a-z-]{1,30}$/.test(status) || !KIND_LABEL[kind] || !/^\d{0,3}$/.test(years) || !/^[01]$/.test(checked)) return null
  const facts: CompanyFacts = { status, active: status === 'active', kind: KIND_LABEL[kind], years: years === '' ? null : Number(years), checked: checked === '1' }
  const statusLabel = STATUS_LABEL[status] ?? status.replace(/-/g, ' ')
  const yearsText = facts.years === null ? null : facts.years < 1 ? 'under a year trading' : `${facts.years} year${facts.years === 1 ? '' : 's'} trading`
  const label = [`${statusLabel.charAt(0).toUpperCase()}${statusLabel.slice(1)} ${facts.kind}`, yearsText, facts.checked ? 'ID and insurance checked by Hobwell' : 'Not yet checked by Hobwell'].filter(Boolean).join(' · ')
  return { ...facts, label }
}
