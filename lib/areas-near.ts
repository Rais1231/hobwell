import 'server-only'
import { TOWNS } from '@/lib/towns'

// Postcode districts within a travel radius of a base postcode, so a business can fill in the areas it covers
// from "HP13, up to 10 miles" instead of typing district codes. Uses postcodes.io (free, open ONS data, no key).
// Distances are between district centres on the British National Grid, which is in metres.

export const RADIUS_MILES = [5, 10, 15] as const
export type RadiusMiles = (typeof RADIUS_MILES)[number]
/** The profile accepts at most this many districts; a dense city at 15 miles can have more. */
export const MAX_AREAS = 40

const METRES_PER_MILE = 1609.344
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/
const FULL_POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?)\d[A-Z]{2}$/

export type NearbyDistrict = { code: string; miles: number; places: string }
export type AreasNearResult = { ok: true; base: string; districts: NearbyDistrict[]; capped: boolean } | { ok: false; reason: 'bad-postcode' | 'not-found' | 'unavailable' }

/** The district (outward code) of a full postcode or a district on its own. */
export function districtOf(input: string) {
  const compact = input.toUpperCase().replace(/\s+/g, '')
  const full = compact.match(FULL_POSTCODE)
  if (full) return full[1]
  return DISTRICT.test(compact) ? compact : null
}

type Outcode = { outcode: string; eastings: number | null; northings: number | null; admin_district: string[] | null; parish: string[] | null }

// Districts the town pages already describe, in Hobwell's own words.
const KNOWN_PLACES = new Map(TOWNS.flatMap(t => t.districts.map(d => [d.code, d.places] as const)))

/** Up to three place names for a district, so "SL7" reads as "Marlow, Little Marlow, Bisham". */
function placesFor(o: Outcode) {
  const known = KNOWN_PLACES.get(o.outcode)
  if (known) return known
  // Towns without a parish council come back as "Reading, unparished area". Those are the main towns, so they go
  // first; county-wide names ("Buckinghamshire, unparished area") say nothing about the district and are dropped.
  const parishes = (o.parish ?? []).filter(Boolean)
  const towns = parishes.filter(p => /unparished area$/i.test(p)).map(p => p.replace(/\s*,\s*unparished area$/i, '').trim()).filter(p => !/shire$/i.test(p))
  const named = parishes.filter(p => !/unparished area$/i.test(p))
  const names = [...new Set([...towns, ...named].length ? [...towns, ...named] : (o.admin_district ?? []))]
  return names.slice(0, 3).join(', ') + (names.length > 3 ? '…' : '')
}

export async function areasNear(postcode: string, miles: RadiusMiles): Promise<AreasNearResult> {
  const base = districtOf(postcode)
  if (!base) return { ok: false, reason: 'bad-postcode' }
  const radius = Math.round(miles * METRES_PER_MILE)
  let res: Response
  try {
    res = await fetch(`https://api.postcodes.io/outcodes/${encodeURIComponent(base)}/nearest?radius=${radius}&limit=100`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86_400 },
    })
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
  if (res.status === 404) return { ok: false, reason: 'not-found' }
  if (!res.ok) return { ok: false, reason: 'unavailable' }
  const data = (await res.json().catch(() => null)) as { result?: Outcode[] | null } | null
  const all = data?.result ?? []
  const centre = all.find(o => o.outcode === base)
  if (!centre || centre.eastings == null || centre.northings == null) return { ok: false, reason: 'not-found' }
  const within = all
    .filter(o => DISTRICT.test(o.outcode) && o.eastings != null && o.northings != null)
    .map(o => ({ code: o.outcode, metres: Math.hypot(o.eastings! - centre.eastings!, o.northings! - centre.northings!), places: placesFor(o) }))
    .filter(o => o.metres <= radius)
    .sort((a, b) => a.metres - b.metres || a.code.localeCompare(b.code))
  return {
    ok: true,
    base,
    districts: within.slice(0, MAX_AREAS).map(o => ({ code: o.code, miles: Math.round((o.metres / METRES_PER_MILE) * 10) / 10, places: o.places })),
    capped: within.length > MAX_AREAS,
  }
}
