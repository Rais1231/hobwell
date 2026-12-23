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
//
// Further official layers from the same API, checked at the postcode's centre point. Each can fail on its own, in
// which case it's reported as "couldn't check" (null), never as "not affected":
//   - green-belt; area-of-outstanding-natural-beauty (now called National Landscapes), national-park and
//     world-heritage-site, where some permitted development rights are reduced
//   - flood-risk-zone: the Environment Agency's Flood Map for Planning (zones 2 and 3)
//   - tree-preservation-zone (area orders) and tree (individually protected trees, close to the postcode)
//   - scheduled-monument: Historic England's scheduled monuments, close to the postcode

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/
const PLANNING = 'https://www.planning.data.gov.uk/entity.json'
const NEAR_METRES = 110
// Individually protected trees are only worth mentioning when they're about as close as a front or back garden.
const TREE_METRES = 40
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
  // null means that layer couldn't be checked just now.
  greenBelt: string[] | null
  landscapes: { name: string; kind: 'national-landscape' | 'national-park' | 'world-heritage'; url: string | null }[] | null
  floodZone: 0 | 2 | 3 | null
  treeAreas: { name: string; url: string | null }[] | null
  treesNearby: number | null
  monuments: { name: string; url: string | null; metres: number }[] | null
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

/** A square of roughly ±m metres around a point, as WKT for planning.data.gov.uk's geometry search. */
function boxAround(lat: number, lng: number, m: number) {
  const dLat = m / 111_320
  const dLng = m / (111_320 * Math.cos((lat * Math.PI) / 180))
  return `POLYGON((${lng - dLng} ${lat - dLat},${lng + dLng} ${lat - dLat},${lng + dLng} ${lat + dLat},${lng - dLng} ${lat + dLat},${lng - dLng} ${lat - dLat}))`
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
    const value: Heritage = { ...base, conservationAreas: [], article4: [], listed: [], listedCapped: false, greenBelt: null, landscapes: null, floodZone: null, treeAreas: null, treesNearby: null, monuments: null }
    cache.set(postcode, { at: Date.now(), value })
    return { ok: true, value }
  }

  const { latitude: lat, longitude: lng } = place
  const box = boxAround(lat, lng, NEAR_METRES)
  const at = { latitude: String(lat), longitude: String(lng) }
  const treeBox = boxAround(lat, lng, TREE_METRES)

  // The optional layers are started first and settle on their own, so one failing never sinks the whole check.
  const optional = Promise.allSettled([
    entities({ dataset: 'green-belt', ...at, limit: '5' }),
    entities({ dataset: 'area-of-outstanding-natural-beauty', ...at, limit: '5' }),
    entities({ dataset: 'national-park', ...at, limit: '5' }),
    entities({ dataset: 'world-heritage-site', ...at, limit: '5' }),
    entities({ dataset: 'flood-risk-zone', ...at, limit: '10' }),
    entities({ dataset: 'tree-preservation-zone', ...at, limit: '10' }),
    entities({ dataset: 'tree', geometry: treeBox, geometry_relation: 'intersects', limit: '100' }),
    entities({ dataset: 'scheduled-monument', geometry: box, geometry_relation: 'intersects', limit: '20' }),
  ])

  try {
    const [conservation, article4, listed] = await Promise.all([
      entities({ dataset: 'conservation-area', ...at, limit: '10' }),
      entities({ dataset: 'article-4-direction-area', ...at, limit: '10' }),
      entities({ dataset: 'listed-building', geometry: box, geometry_relation: 'intersects', limit: '100' }),
    ])
    const [greenBelt, aonb, park, worldHeritage, flood, treeZones, trees, monuments] = await optional
    const ok = <T>(result: PromiseSettledResult<T>) => (result.status === 'fulfilled' ? result.value : null)
    const named = (result: PromiseSettledResult<{ list: Entity[] }>, fallback: string) => ok(result)?.list.map(e => ({ name: text(e.name) ?? fallback, url: httpsUrl(e['documentation-url']) })) ?? null
    const landscapeParts = [
      [named(aonb, 'National Landscape'), 'national-landscape'],
      [named(park, 'National Park'), 'national-park'],
      [named(worldHeritage, 'World Heritage Site'), 'world-heritage'],
    ] as const
    const floodLevels = ok(flood)?.list.map(e => Number(e['flood-risk-level'])).filter(n => n === 2 || n === 3)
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
      greenBelt: ok(greenBelt)?.list.map(e => text(e.name) ?? 'Green belt') ?? null,
      landscapes: landscapeParts.some(([list]) => list === null) ? null : landscapeParts.flatMap(([list, kind]) => (list ?? []).map(l => ({ ...l, kind }))),
      floodZone: floodLevels ? (floodLevels.includes(3) ? 3 : floodLevels.includes(2) ? 2 : 0) : null,
      treeAreas: named(treeZones, 'Tree preservation order'),
      treesNearby: ok(trees)?.list.length ?? null,
      monuments:
        ok(monuments)
          ?.list.map(e => {
            const point = /POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/.exec(String(e.point ?? ''))
            return { name: titleCase(text(e.name) ?? 'Scheduled monument'), url: httpsUrl(e['documentation-url']), metres: point ? metres(lat, lng, Number(point[2]), Number(point[1])) : NEAR_METRES }
          })
          .sort((a, b) => a.metres - b.metres)
          .slice(0, 5) ?? null,
    }
    cache.set(postcode, { at: Date.now(), value })
    if (cache.size > 2000) cache.delete(cache.keys().next().value as string)
    return { ok: true, value }
  } catch (error) {
    console.warn('[heritage] lookup failed:', error instanceof Error ? error.message : error)
    return { ok: false, reason: 'unavailable' }
  }
}
