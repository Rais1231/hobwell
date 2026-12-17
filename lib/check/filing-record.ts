/**
 * How quickly a company files its annual accounts after its year end — facts only.
 * We deliberately don't label past years "late": historical deadlines depend on extensions,
 * shortened periods and pandemic-era rules that the public record doesn't show. Whether
 * accounts are overdue *now* comes straight from Companies House instead.
 */

export type AccountsFiling = { date: string; made_up_date?: string }

export type FilingYear = { madeUpTo: string; filedOn: string; daysAfterYearEnd: number }

export type FilingRecord = { years: FilingYear[]; typicalDays: number | null; usualLimitDays: number; nextDue: string | null }

const DAY = 86_400_000
const d = (iso: string) => new Date(`${iso}T00:00:00Z`).getTime()

export function filingRecord(filings: AccountsFiling[], companyType: string | undefined, nextDue: string | null): FilingRecord {
  const firstFilingFor = new Map<string, string>()
  for (const f of filings) {
    if (!f.made_up_date || !f.date) continue
    const prev = firstFilingFor.get(f.made_up_date)
    if (!prev || f.date < prev) firstFilingFor.set(f.made_up_date, f.date)
  }

  const years = [...firstFilingFor.entries()]
    .map(([madeUpTo, filedOn]) => ({ madeUpTo, filedOn, daysAfterYearEnd: Math.round((d(filedOn) - d(madeUpTo)) / DAY) }))
    .filter(y => y.daysAfterYearEnd >= 0)
    .sort((a, b) => a.madeUpTo.localeCompare(b.madeUpTo))
    .slice(-10)

  const sorted = years.map(y => y.daysAfterYearEnd).sort((a, b) => a - b)
  const typicalDays = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null
  return { years, typicalDays, usualLimitDays: companyType === 'plc' ? 182 : 274, nextDue }
}
