import 'server-only'
import { cache } from 'react'
import { directorHistory, getAccountsFilings, getOfficers, getProfile, officialUrl, possibleDisqualification, type CompanyProfile, type Filing, type Officer } from './companies-house'
import { filingRecord, type FilingRecord } from './filing-record'
import { assess, type Band, type Signal } from './signals'
import { STATEMENTS, SUPPRESSED, type CompanyStatement } from './statements'
import { foodRatings, isFoodBusiness, paymentReport, type FoodRating, type PaymentReport } from './sources'

export type Report = {
  profile: CompanyProfile
  officers: Officer[]
  filings: Filing[]
  record: FilingRecord
  payment: PaymentReport | null
  food: FoodRating[]
  band: Band
  signals: Signal[]
  officialUrl: string
  statement: CompanyStatement | null
}

export const buildReport = cache(async (number: string): Promise<{ ok: true; report: Report } | { ok: false; reason: 'not-configured' | 'not-found' | 'rate-limited' | 'failed' }> => {
  const profile = await getProfile(number)
  if (!profile.ok) return profile

  const p = profile.data
  const [officers, filings, food] = await Promise.all([
    getOfficers(number),
    getAccountsFilings(number),
    isFoodBusiness(p.sic_codes) ? foodRatings(p.company_name) : Promise.resolve([]),
  ])

  const current = officers.filter(o => !o.resigned_on && /director/.test(o.officer_role)).slice(0, 6)
  const [matches, history] = await Promise.all([
    Promise.all(current.map(async o => ((await possibleDisqualification(o)) ? o.name : null))),
    directorHistory(number, officers).catch(() => null),
  ])
  const payment = paymentReport(number)
  const url = officialUrl(number)
  const record = filingRecord(filings.filter(f => f.type?.startsWith('AA') && f.type !== 'AA01').map(f => ({ date: f.date, made_up_date: f.description_values?.made_up_date })), p.type, p.accounts?.next_due ?? null)
  const hidden = new Set(SUPPRESSED[number] ?? [])
  const { band, signals } = assess({
    profile: p,
    officers,
    disqualifiedMatches: hidden.has('disq') ? [] : matches.filter((m): m is string => !!m),
    history,
    payment,
    food: hidden.has('food-low') || hidden.has('food-good') ? [] : food,
    today: new Date(),
    officialUrl: url,
    record,
  })

  return { ok: true, report: { profile: p, officers, filings, record, payment, food, band, signals: signals.filter(s => !hidden.has(s.id)), officialUrl: url, statement: STATEMENTS[number] ?? null } }
})

