import 'server-only'
import index from './payment-practices.json'

export type PaymentReport = {
  periodEnd: string
  filed: string
  avgDays: number | null
  pctWithin30: number | null
  pctOver60: number | null
  pctLate: number | null
  longestTerms: number | null
  url: string
}

type Row = [string, string, number | null, number | null, number | null, number | null, number | null, string]
const DATA = index as unknown as { builtAt: string; reports: Record<string, Row> }
const REPORTS = DATA.reports
export const PAYMENT_INDEX_BUILT = DATA.builtAt

/** Latest statutory payment-practices report (large companies only), from the last three years. */
export function paymentReport(companyNumber: string): PaymentReport | null {
  const r = REPORTS[companyNumber]
  if (!r) return null
  return {
    periodEnd: r[0],
    filed: r[1],
    avgDays: r[2],
    pctWithin30: r[3],
    pctOver60: r[4],
    pctLate: r[5],
    longestTerms: r[6],
    url: `https://check-payment-practices.service.gov.uk/report/${r[7]}`,
  }
}

const ALL_AVG_DAYS = Object.values(REPORTS)
  .map(r => r[2])
  .filter((n): n is number => typeof n === 'number')
  .sort((a, b) => a - b)

/** Share of large UK companies (with a published report) that take longer on average to pay. */
export function slowerThanShare(avgDays: number) {
  if (!ALL_AVG_DAYS.length) return null
  let lo = 0
  let hi = ALL_AVG_DAYS.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ALL_AVG_DAYS[mid] <= avgDays) lo = mid + 1
    else hi = mid
  }
  return { pct: Math.round(((ALL_AVG_DAYS.length - lo) / ALL_AVG_DAYS.length) * 100), of: ALL_AVG_DAYS.length, median: ALL_AVG_DAYS[ALL_AVG_DAYS.length >> 1] }
}

export type FoodRating = { name: string; address: string; rating: string; date: string | null; authority: string; url: string }

const FOOD_SIC = /^(10|11|56|4711|4721|4722|4723|4724|4725|4729)/

export const isFoodBusiness = (sic: string[] = []) => sic.some(c => FOOD_SIC.test(c))

const cleanName = (s: string) => s.replace(/\b(LIMITED|LTD|PLC|LLP|CIC|THE)\b\.?/gi, '').replace(/\s+/g, ' ').trim()

/** FSA ratings for premises trading under this company's name. Shown as possible matches, not proof. */
export async function foodRatings(companyName: string): Promise<FoodRating[]> {
  const name = cleanName(companyName)
  if (name.length < 3) return []
  try {
    const res = await fetch(`https://api.ratings.food.gov.uk/Establishments?name=${encodeURIComponent(name)}&pageSize=6`, {
      headers: { 'x-api-version': '2', Accept: 'application/json' },
      next: { revalidate: 86_400 },
    })
    if (!res.ok) return []
    const json = (await res.json()) as {
      establishments?: { FHRSID: number; BusinessName: string; AddressLine1?: string; AddressLine2?: string; AddressLine3?: string; PostCode?: string; RatingValue: string; RatingDate?: string; LocalAuthorityName: string }[]
    }
    return (json.establishments ?? []).map(e => ({
      name: e.BusinessName,
      address: [e.AddressLine1, e.AddressLine2, e.AddressLine3, e.PostCode].filter(Boolean).join(', '),
      rating: e.RatingValue,
      date: e.RatingDate ? e.RatingDate.slice(0, 10) : null,
      authority: e.LocalAuthorityName,
      url: `https://ratings.food.gov.uk/business/${e.FHRSID}`,
    }))
  } catch {
    return []
  }
}
