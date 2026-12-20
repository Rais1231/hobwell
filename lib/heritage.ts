import 'server-only'

// "Is my home listed or in a conservation area?" by postcode (/tools/listed-building-check).
//
// Postcode → location from postcodes.io (ONS data), then three official datasets from planning.data.gov.uk
// (Ministry of Housing, Communities and Local Government), England only:
//   - conservation-area: polygons, so "this postcode is inside X" is reliable where the council has published it
//   - article-4-direction-area: polygons where councils have removed some permitted development rights
//   - listed-building: Historic England's National Heritage List, one point per building, so we list the listed
//     buildings close to the postcode and let the person pick theirs, rather than guess from a point
// Council coverage of conservation areas is still incomplete, so "not found" is never shown as "not in one".

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/
const PLANNING = 'https://www.planning.data.gov.uk/entity.json'
const NEAR_METRES = 110
const TIMEOUT = 8000

export type Heritage = {
  postcode: string
  country: string
  district: string | null
  england: boolean
  conservationAreas: { name: string; url: string | null }[]
  article4: { name: string; url: string | null }[]
  listed: { name: string; grade: string | null; url: string | null; metres: number }[]
  listedCapped: boolean
}

type Fail = { ok: false; reason: 'bad-postcode' | 'not-found' | 'unavailable' }

export const normalisePostcode = (value: unknown) => {
  const raw = typeof value === 'string' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''
  return raw.length >= 5 && raw.length <= 7 ? `${raw.slice(0, -3)} ${raw.slice(-3)}` : ''
}

const cache = new Map<string, { at: number; value: Heritage }>()
const CACHE_MS = 6 * 60 * 60 * 1000

type Entity = Record<string, unknown>
async function entities(params: Record<string, string>): Promise<{ list: Entity[]; capped: boolean }> {
  const url = new URL(PLANNING)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`planning.data.gov.uk ${res.status}`)
  const data = (await res.json()) as { entities?: Entity[]; count_is_capped?: boolean }
  return { list: data.entities ?? [], capped: Boolean(data.count_is_capped) }
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null)
const httpsUrl = (value: unknown) => {
  const url = text(value)
  return url && /^https?:\/\//i.test(url) ? url : null
}
const titleCase = (value: string) => value.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase()).replace(/\b(Of|And|The|At|On|In)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase())

/** Metres between two points, close enough at street scale. */
function metres(lat1: number, lng1: number, lat2: number, lng2: number) {
  const x = ((lng2 - lng1) * Math.PI) / 180 * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180)
  const y = ((lat2 - lat1) * Math.PI) / 180
  return Math.round(Math.sqrt(x * x + y * y) * 6_371_000)
}

export async function heritageFor(input: unknown): Promise<{ ok: true; value: Heritage } | Fail> {
  const postcode = normalisePostcode(input)
  if (!POSTCODE.test(postcode)) return { ok: false, reason: 'bad-postcode' }
  const hit = cache.get(postcode)
  if (hit && Date.now() - hit.at < CACHE_MS) return { ok: true, value: hit.value }

  type Place = { latitude: number; longitude: number; country: string; admin_district: string | null }
  let place: Place | null = null
  try {
    const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.replace(' ', ''))}`, { signal: AbortSignal.timeout(TIMEOUT) })
    if (res.status === 404) return { ok: false, reason: 'not-found' }
    if (!res.ok) return { ok: false, reason: 'unavailable' }
    place = ((await res.json()) as { result?: Place }).result ?? null
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
  if (!place || typeof place.latitude !== 'number' || typeof place.longitude !== 'number') return { ok: false, reason: 'not-found' }

  const base = { postcode, country: place.country, district: place.admin_district ?? null, england: place.country === 'England' }
  if (!base.england) {
    const value: Heritage = { ...base, conservationAreas: [], article4: [], listed: [], listedCapped: false }
    cache.set(postcode, { at: Date.now(), value })
    return { ok: true, value }
  }

  const { latitude: lat, longitude: lng } = place
  const dLat = NEAR_METRES / 111_320
  const dLng = NEAR_METRES / (111_320 * Math.cos((lat * Math.PI) / 180))
  const box = `POLYGON((${lng - dLng} ${lat - dLat},${lng + dLng} ${lat - dLat},${lng + dLng} ${lat + dLat},${lng - dLng} ${lat + dLat},${lng - dLng} ${lat - dLat}))`
  const at = { latitude: String(lat), longitude: String(lng) }

  try {
    const [conservation, article4, listed] = await Promise.all([
      entities({ dataset: 'conservation-area', ...at, limit: '10' }),
      entities({ dataset: 'article-4-direction-area', ...at, limit: '10' }),
      entities({ dataset: 'listed-building', geometry: box, geometry_relation: 'intersects', limit: '100' }),
    ])
    const value: Heritage = {
      ...base,
      conservationAreas: conservation.list.map(e => ({ name: text(e.name) ?? 'Conservation area', url: httpsUrl(e['documentation-url']) })),
      article4: article4.list.map(e => ({ name: text(e.name) ?? 'Article 4 direction', url: httpsUrl(e['documentation-url']) })),
      listed: listed.list
        .map(e => {
          const point = /POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/.exec(String(e.point ?? ''))
          return {
            name: titleCase(text(e.name) ?? 'Listed building'),
            grade: text(e['listed-building-grade']),
            url: httpsUrl(e['documentation-url']),
            metres: point ? metres(lat, lng, Number(point[2]), Number(point[1])) : NEAR_METRES,
          }
        })
        .filter(b => b.metres <= NEAR_METRES * 1.45)
        .sort((a, b) => a.metres - b.metres)
        .slice(0, 60),
      listedCapped: listed.capped || listed.list.length >= 100,
    }
    cache.set(postcode, { at: Date.now(), value })
    if (cache.size > 2000) cache.delete(cache.keys().next().value as string)
    return { ok: true, value }
  } catch (error) {
    console.warn('[heritage] lookup failed:', error instanceof Error ? error.message : error)
    return { ok: false, reason: 'unavailable' }
  }
}
