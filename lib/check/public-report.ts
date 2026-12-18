import 'server-only'
import { STATUS_LABEL } from './companies-house'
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
      office: [office?.premises, office?.address_line_1, office?.locality, office?.postal_code].filter(Boolean).join(', ') || null,
      nextAccountsDue: p.accounts?.next_due ?? null,
      nextStatementDue: p.confirmation_statement?.next_due ?? null,
      directors: directors.length,
    },
    record: r.record,
    payment: r.payment,
    statement: r.statement,
    officialUrl: r.officialUrl,
    checkedAt: new Date().toISOString(),
  }
}

export type PublicReport = ReturnType<typeof publicReport>

const KEEP_UPPER = new Set(['LLP', 'UK', 'CIC', 'UPVC', 'GB', 'HVAC'])

/** "OAK & FORM JOINERY LTD" → "Oak & Form Joinery Ltd", matching how the page shows names. */
export function niceName(name: string) {
  return name
    .split(/(\s+|-|\/|&)/)
    .map(word => {
      if (!/[A-Z]/.test(word)) return word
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
