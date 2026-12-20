import 'server-only'

/**
 * Companies House Public Data API. Free key from developer.company-information.service.gov.uk,
 * set as COMPANIES_HOUSE_API_KEY. Responses are cached for a day so repeat checks cost nothing.
 */
const BASE = 'https://api.company-information.service.gov.uk'
const DAY = 86_400

export type Address = { address_line_1?: string; address_line_2?: string; locality?: string; postal_code?: string; premises?: string }

export type CompanyProfile = {
  company_name: string
  company_number: string
  company_status?: string
  company_status_detail?: string
  date_of_creation?: string
  date_of_cessation?: string
  type?: string
  sic_codes?: string[]
  registered_office_address?: Address
  accounts?: { overdue?: boolean; next_due?: string; last_accounts?: { made_up_to?: string; type?: string } }
  confirmation_statement?: { overdue?: boolean; next_due?: string; last_made_up_to?: string }
  has_insolvency_history?: boolean
  has_been_liquidated?: boolean
  undeliverable_registered_office_address?: boolean
  registered_office_is_in_dispute?: boolean
  previous_company_names?: { name: string; ceased_on: string; effective_from: string }[]
  has_charges?: boolean
}

export type Officer = {
  name: string
  officer_role: string
  appointed_on?: string
  resigned_on?: string
  date_of_birth?: { month: number; year: number }
}

export type SearchHit = {
  company_number: string
  title: string
  company_status?: string
  date_of_creation?: string
  address_snippet?: string
  company_type?: string
}

export type Filing = { date: string; category: string; description: string; type: string; description_values?: { made_up_date?: string } }

export type ChResult<T> = { ok: true; data: T } | { ok: false; reason: 'not-configured' | 'not-found' | 'rate-limited' | 'failed' }

const apiKey = () => process.env.COMPANIES_HOUSE_API_KEY?.replace(/\s+/g, '') ?? ''

export const chReady = () => Boolean(apiKey())

async function ch<T>(path: string): Promise<ChResult<T>> {
  const key = apiKey()
  if (!key) return { ok: false, reason: 'not-configured' }
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString('base64')}` },
      next: { revalidate: DAY },
    })
    if (res.status === 400 || res.status === 401) {
      console.error('Companies House rejected COMPANIES_HOUSE_API_KEY — it should be a REST API key (a 36-character code like xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).')
      return { ok: false, reason: 'not-configured' }
    }
    if (res.status === 404) return { ok: false, reason: 'not-found' }
    if (res.status === 429) return { ok: false, reason: 'rate-limited' }
    if (!res.ok) return { ok: false, reason: 'failed' }
    return { ok: true, data: (await res.json()) as T }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}

/** Company numbers are 8 characters: digits, or a two-letter prefix (SC, NI, OC…) and six digits. */
export function normaliseNumber(raw: string) {
  const s = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (/^\d{1,8}$/.test(s)) return s.padStart(8, '0')
  if (/^[A-Z]{2}\d{6}$/.test(s)) return s
  return null
}

export async function searchCompanies(q: string) {
  const r = await ch<{ items?: SearchHit[] }>(`/search/companies?q=${encodeURIComponent(q)}&items_per_page=12`)
  return r.ok ? { ok: true as const, data: r.data.items ?? [] } : r
}

export type AdvancedHit = {
  company_number: string
  company_name: string
  company_status?: string
  date_of_creation?: string
  sic_codes?: string[]
  registered_office_address?: { locality?: string; postal_code?: string }
}

export async function advancedSearch(params: Record<string, string>) {
  const r = await ch<{ items?: AdvancedHit[]; hits?: number }>(`/advanced-search/companies?${new URLSearchParams(params)}`)
  return r.ok ? { ok: true as const, items: r.data.items ?? [], hits: r.data.hits ?? 0 } : r
}

export const getProfile = (n: string) => ch<CompanyProfile>(`/company/${n}`)

export async function getOfficers(n: string) {
  const r = await ch<{ items?: Officer[] }>(`/company/${n}/officers?items_per_page=100`)
  return r.ok ? (r.data.items ?? []) : []
}

/** Like getOfficers, but null when the register couldn't be read, so a failed lookup is never mistaken for "no officers". */
export async function getOfficersOrNull(n: string) {
  const r = await ch<{ items?: Officer[] }>(`/company/${n}/officers?items_per_page=100`)
  return r.ok ? (r.data.items ?? []) : null
}

export async function getAccountsFilings(n: string) {
  const r = await ch<{ items?: Filing[] }>(`/company/${n}/filing-history?category=accounts&items_per_page=12`)
  return r.ok ? (r.data.items ?? []) : []
}

type DisqualifiedHit = { title?: string; date_of_birth?: string | { month?: number; year?: number } }

const nameKey = (s: string) =>
  s
    .toUpperCase()
    .replace(/\b(MR|MRS|MS|MISS|DR|SIR)\b\.?/g, '')
    .replace(/[^A-Z ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ')

/** Only counts as a possible match when the full name AND birth month/year agree. */
export async function possibleDisqualification(officer: Officer) {
  if (!officer.date_of_birth) return false
  const r = await ch<{ items?: DisqualifiedHit[] }>(`/search/disqualified-officers?q=${encodeURIComponent(officer.name)}&items_per_page=10`)
  if (!r.ok) return false
  const want = nameKey(officer.name)
  return (r.data.items ?? []).some(hit => {
    if (!hit.title || nameKey(hit.title) !== want) return false
    const dob = hit.date_of_birth
    if (!dob) return false
    if (typeof dob === 'string') {
      const [y, m] = dob.split('-').map(Number)
      return y === officer.date_of_birth!.year && m === officer.date_of_birth!.month
    }
    return dob.year === officer.date_of_birth!.year && dob.month === officer.date_of_birth!.month
  })
}

export { STATUS_LABEL } from './labels'

export const officialUrl = (n: string) => `https://find-and-update.company-information.service.gov.uk/company/${n}`
