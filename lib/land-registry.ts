import 'server-only'
import { asc, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { districtSales } from '@/lib/db/schema'

// Recently sold homes by postcode district, from HM Land Registry Price Paid Data (Open Government Licence). Homes
// that changed hands lately are where renovation starts, so the leaflet planner shows them next to planning
// approvals. Only district and street totals are kept: never owners, prices or house numbers, and the leaflets stay
// unaddressed. Each district takes ~10 seconds to read, so the nightly run refreshes a couple of them at a time.

const PPD = 'https://landregistry.data.gov.uk/app/ppd/ppd_data.csv'
const MONTHS = 6
const PER_RUN = 2

function parseCsvLine(line: string) {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out
}

const title = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())

export async function readDistrict(district: string) {
  const since = new Date(Date.now() - MONTHS * 30.44 * 86_400_000).toISOString().slice(0, 10)
  const res = await fetch(`${PPD}?header=true&limit=all&min_date=${since}&postcode=${encodeURIComponent(district)}`, {
    headers: { 'User-Agent': 'Hobwell/1.0 (+https://hobwell.co.uk; mailto:hello@hobwell.co.uk)' },
    signal: AbortSignal.timeout(25_000),
  })
  if (!res.ok) throw new Error(`Land Registry ${res.status}`)
  const lines = (await res.text()).split(/\r?\n/).filter(Boolean)
  const head = parseCsvLine(lines[0] ?? '')
  const col = (name: string) => head.indexOf(name)
  const [iPostcode, iStreet, iTown, iCategory] = [col('postcode'), col('street'), col('town'), col('transaction_category')]
  const streets = new Map<string, { street: string; town: string; count: number }>()
  let sold = 0
  for (const line of lines.slice(1)) {
    const r = parseCsvLine(line)
    // Standard sales only (category A), in exactly this district (a search for "HP1" mustn't count HP10-HP16).
    if (r[iCategory] !== 'A' || (r[iPostcode] ?? '').split(' ')[0] !== district) continue
    sold++
    const street = title(r[iStreet] ?? '')
    if (!street) continue
    const key = `${street}|${r[iTown]}`
    const s = streets.get(key) ?? { street, town: title(r[iTown] ?? ''), count: 0 }
    s.count++
    streets.set(key, s)
  }
  return { sold, since, streets: [...streets.values()].sort((a, b) => b.count - a.count || a.street.localeCompare(b.street)).slice(0, 8) }
}

/** Nightly: refresh the districts the planner shows that are missing or oldest. */
export async function refreshDistrictSales(districts: string[]) {
  if (!districts.length) return { refreshed: 0 }
  const known = await db.select({ district: districtSales.district, at: districtSales.refreshedAt }).from(districtSales).where(inArray(districtSales.district, districts)).orderBy(asc(districtSales.refreshedAt))
  const seen = new Map(known.map(k => [k.district, k.at.getTime()]))
  const due = [...districts].sort((a, b) => (seen.get(a) ?? 0) - (seen.get(b) ?? 0)).filter(d => (seen.get(d) ?? 0) < Date.now() - 6 * 86_400_000).slice(0, PER_RUN)
  let refreshed = 0
  for (const district of due) {
    const r = await readDistrict(district).catch(() => null)
    if (!r) continue
    await db.insert(districtSales).values({ district, ...r, refreshedAt: new Date() }).onConflictDoUpdate({ target: districtSales.district, set: { ...r, refreshedAt: new Date() } })
    refreshed++
  }
  return { refreshed }
}

export async function salesFor(districts: string[]) {
  if (!districts.length) return new Map<string, { sold: number; streets: { street: string; town: string; count: number }[] }>()
  const rows = await db.select().from(districtSales).where(inArray(districtSales.district, districts)).catch(() => [])
  return new Map(rows.map(r => [r.district, { sold: r.sold, streets: r.streets }]))
}
