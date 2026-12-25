import 'server-only'

// Working days in England and Wales: Monday to Friday, not bank holidays, counted in London time.
// Bank holidays come from GOV.UK's official list. If it can't be loaded, only weekends are skipped, which makes
// deadlines earlier, never later, so a promise to a customer is never stretched by a failed lookup.

const ZONE = 'Europe/London'
let holidays: { dates: Set<string>; loadedAt: number } | null = null

async function bankHolidays() {
  if (holidays && Date.now() - holidays.loadedAt < 24 * 60 * 60 * 1000) return holidays.dates
  try {
    const res = await fetch('https://www.gov.uk/bank-holidays.json', { signal: AbortSignal.timeout(5000), next: { revalidate: 86_400 } })
    if (!res.ok) throw new Error(`GOV.UK answered ${res.status}`)
    const data = (await res.json()) as { 'england-and-wales'?: { events?: { date?: unknown }[] } }
    const dates = new Set((data['england-and-wales']?.events ?? []).map(e => e.date).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))
    if (!dates.size) throw new Error('empty list')
    holidays = { dates, loadedAt: Date.now() }
    return dates
  } catch (error) {
    console.warn('[working-days] bank holidays unavailable, skipping weekends only:', error instanceof Error ? error.message : error)
    return holidays?.dates ?? new Set<string>()
  }
}

/** The London calendar date of an instant, as YYYY-MM-DD. */
export const londonDate = (at: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)

const nextDate = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
const isWeekend = (iso: string) => [0, 6].includes(new Date(`${iso}T00:00:00Z`).getUTCDay())

/** The instant London's clocks reach midnight at the start of that date. */
function londonMidnight(iso: string) {
  const guess = Date.parse(`${iso}T00:00:00Z`)
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(guess).map(p => [p.type, p.value]))
  const wall = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute))
  return new Date(guess - (wall - guess))
}

/**
 * The end of the nth working day after the day of `from` (that day itself doesn't count), London time.
 * Something received on Monday with n = 3 is due by the end of Thursday; on Friday, by the end of Wednesday.
 */
export async function endOfWorkingDay(from: Date, n: number) {
  const off = await bankHolidays()
  let day = londonDate(from)
  for (let counted = 0; counted < n; ) {
    day = nextDate(day)
    if (!isWeekend(day) && !off.has(day)) counted++
  }
  return { date: day, endsAt: londonMidnight(nextDate(day)) }
}

/** Whole working days from the day of `from` to the day of `to`, not counting the first day. */
export async function workingDaysBetween(from: Date, to: Date) {
  const off = await bankHolidays()
  const last = londonDate(to)
  let day = londonDate(from)
  let count = 0
  while (day < last) {
    day = nextDate(day)
    if (!isWeekend(day) && !off.has(day)) count++
  }
  return count
}
