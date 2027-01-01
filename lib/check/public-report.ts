import 'server-only'
import { recordIdForCompany } from '@/lib/open-standard'
import { STATUS_LABEL } from './companies-house'
import { isCurated } from './local-companies'
import { isTradeCompany, standingFrom } from './standing'
import { questionsFor } from './questions'
import type { Report } from './report'
import { scan } from './scan'
import { BAND } from './signals'

/** The report as the browser sees it. Shared by the JSON API and the server-built /check/[number] page. */
export function publicReport(number: string, r: Report) {
  const p = r.profile
  const office = p.registered_office_address
  const directors = r.officers.filter(o => !o.resigned_on && /director/.test(o.officer_role))
  const active = p.company_status === 'active'
  const standing = standingFrom(p)
  // A small trade company's registered office is often the director's home, so the page shows the town and
  // postcode area only. The full address stays one click away on Companies House.
  const outward = office?.postal_code?.trim().toUpperCase().split(/\s+/)[0]
  const area = [office?.locality, outward].filter(Boolean).join(', ') || null

  return {
    number,
    name: p.company_name,
    status: p.company_status ? STATUS_LABEL[p.company_status] ?? p.company_status.replace(/-/g, ' ') : 'Unknown',
    active,
    band: r.band,
    label: BAND[r.band].label,
    summary: BAND[r.band].summary,
    signals: r.signals,
    scan: scan(r),
    questions: active ? questionsFor(r.signals) : [],
    sheet: {
      incorporated: p.date_of_creation ?? null,
      closed: p.date_of_cessation ?? null,
      office: area,
      nextAccountsDue: p.accounts?.next_due ?? null,
      nextStatementDue: p.confirmation_statement?.next_due ?? null,
      directors: directors.length,
    },
    record: r.record,
    payment: r.payment,
    statement: r.statement,
    officialUrl: r.officialUrl,
    // For a trade company the register shows has stopped trading, the page offers help to its customers.
    // The wording is the register's own ("is in liquidation"), never Hobwell's judgement.
    ceased: isTradeCompany(p.sic_codes) && standing.blocked ? standing.reason : null,
    trade: isTradeCompany(p.sic_codes),
    // Still trading by the register's own terms (not closed, insolvent or being struck off).
    trading: active && !standing.blocked,
    sic: p.sic_codes ?? [],
    // The registered office's postcode district only (already shown in the page's "office" line), for local links.
    outward: outward ?? null,
    // In the curated set search engines are asked to index (lib/check/local-companies.ts). Companies with a
    // Hobwell record are indexed too; see isIndexed in app/check/[number]/route.ts.
    curated: isCurated(p),
    // Filled in by withContext for indexed pages: the server-built "About this company" section.
    contextHtml: null as string | null,
    // Filled in by withRecord: the business's public Hobwell record, if it has claimed this company.
    hobwellRecord: null as string | null,
    checkedAt: new Date().toISOString(),
  }
}

/** Adds the business's Hobwell record, if a listed business has this company number. */
export async function withRecord<T extends { number: string; hobwellRecord: string | null }>(report: T): Promise<T> {
  const id = await recordIdForCompany(report.number).catch(() => null)
  return { ...report, hobwellRecord: id }
}

export type PublicReport = ReturnType<typeof publicReport>

const KEEP_UPPER = new Set(['LLP', 'UK', 'CIC', 'UPVC', 'GB', 'HVAC'])

// Linking words read naturally in lower case mid-name: "G. AND S. ACCOUNTANTS" → "G. and S. Accountants".
const SMALL_WORDS = new Set(['AND', 'OF', 'THE', 'IN', 'ON', 'AT', 'TO'])

/** "OAK & FORM JOINERY LTD" → "Oak & Form Joinery Ltd", matching how the page shows names. */
export function niceName(name: string) {
  return name
    .split(/(\s+|-|\/|&)/)
    .map((word, i) => {
      if (!/[A-Z]/.test(word)) return word
      if (i > 0 && SMALL_WORDS.has(word)) return word.toLowerCase()
      if (KEEP_UPPER.has(word)) return word
      if (word === 'PLC') return 'plc'
      if (word === 'LTD') return 'Ltd'
      // Abbreviations stay in capitals: dotted ones (P.L.C.) and short ones with no vowels (BP, HSBC, BT).
      if (/^([A-Z]\.){2,}[A-Z]?\.?$/.test(word) || (/^[B-DF-HJ-NP-TV-XZ]{2,5}$/.test(word) && !/^(MR|MRS|MS|DR)$/.test(word))) return word
      return word.charAt(0) + word.slice(1).toLowerCase()
    })
    .join('')
}

/** The site's public address: the production domain once published, otherwise the address the request arrived on. */
export function siteOrigin(request: Request) {
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  const url = new URL(request.url)
  const host = request.headers.get('x-forwarded-host') ?? url.host
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  return `${proto}://${host}`
}
