import 'server-only'

// The Bank of England base rate history (series IUDBEDR, daily), for the late payment interest calculator.
//
// Under the Late Payment of Commercial Debts (Interest) Act 1998, statutory interest is 8% plus the "reference
// rate": the base rate in force on 31 December (for debts that become overdue from 1 January to 30 June) or on
// 30 June (for debts that become overdue from 1 July to 31 December). It stays fixed for that debt.

const SOURCE = 'https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=01/Jan/2015&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N'
const CACHE_MS = 12 * 60 * 60 * 1000
const MONTHS: Record<string, string> = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' }

let cache: { at: number; rates: [string, number][] } | null = null

/** Daily base rate, oldest first, as [ISO date, percent]. */
async function history() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rates
  const res = await fetch(SOURCE, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Hobwell/1.0; +https://hobwell.co.uk)' }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`Bank of England ${res.status}`)
  const rates: [string, number][] = []
  for (const line of (await res.text()).split('\n')) {
    const m = /^(\d{2}) ([A-Z][a-z]{2}) (\d{4}),([\d.]+)/.exec(line.trim())
    if (m && MONTHS[m[2]]) rates.push([`${m[3]}-${MONTHS[m[2]]}-${m[1]}`, Number(m[4])])
  }
  if (rates.length < 100) throw new Error('Bank of England data looked incomplete')
  rates.sort((a, b) => a[0].localeCompare(b[0]))
  cache = { at: Date.now(), rates }
  return rates
}

/** The base rate in force on a day: the latest published rate on or before it. */
function rateOn(rates: [string, number][], day: string) {
  let found: number | null = null
  for (const [date, rate] of rates) {
    if (date > day) break
    found = rate
  }
  return found
}

/**
 * The reference rate for a debt that became overdue on `overdueFrom` (ISO date): the rate on the 31 December or
 * 30 June before the six-month period it falls in. Also returns today's rate, for context.
 */
export async function referenceRate(overdueFrom: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(overdueFrom)) return null
  const [year, month] = overdueFrom.split('-').map(Number)
  const referenceDate = month <= 6 ? `${year - 1}-12-31` : `${year}-06-30`
  const rates = await history()
  const rate = rateOn(rates, referenceDate)
  if (rate === null) return null
  return { referenceDate, rate, today: rates[rates.length - 1][1], latestDate: rates[rates.length - 1][0] }
}
