import 'server-only'

// Seasonal alerts for the homepage (/api/season): freezing nights or gales forecast in the next 48 hours bring the
// matching guides to the top. Forecasts from MET Norway (api.met.no, CC BY 4.0, free for commercial use; credited
// on the banner), whose terms ask for an identifying User-Agent and caching, so each point is fetched at most
// every 3 hours. Any failure means no banner, never a wrong one.

const POINTS = [
  { name: 'High Wycombe', lat: 51.63, lon: -0.75 },
  { name: 'London', lat: 51.51, lon: -0.13 },
  { name: 'Birmingham', lat: 52.48, lon: -1.9 },
  { name: 'Manchester', lat: 53.48, lon: -2.24 },
  { name: 'Bristol', lat: 51.45, lon: -2.59 },
]
const FREEZE_C = -2
// Sustained wind, as the UK forecast has no gusts: 17 m/s is about 38 mph, gale force.
const GALE_MS = 17
const HOURS = 48

export type Season = { mode: 'freeze' | 'storm' | null; low: number | null; wind: number | null }

type Forecast = { properties: { timeseries: { time: string; data: { instant: { details: { air_temperature?: number; wind_speed?: number } } } }[] } }

async function point(lat: number, lon: number) {
  const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, {
    headers: { 'User-Agent': 'hobwell.co.uk hello@hobwell.co.uk' },
    next: { revalidate: 10_800 },
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) return null
  const data = (await res.json()) as Forecast
  const until = Date.now() + HOURS * 3_600_000
  const steps = data.properties.timeseries.filter(t => Date.parse(t.time) <= until).map(t => t.data.instant.details)
  if (!steps.length) return null
  return { low: Math.min(...steps.map(s => s.air_temperature ?? 99)), wind: Math.max(...steps.map(s => s.wind_speed ?? 0)) }
}

export async function currentSeason(): Promise<Season> {
  const results = (await Promise.all(POINTS.map(p => point(p.lat, p.lon).catch(() => null)))).filter(r => r !== null)
  if (!results.length) return { mode: null, low: null, wind: null }
  const low = Math.min(...results.map(r => r.low))
  const wind = Math.max(...results.map(r => r.wind))
  // Gales first: they cause the most damage and the most urgent jobs.
  const mode = wind >= GALE_MS ? 'storm' : low <= FREEZE_C ? 'freeze' : null
  return { mode, low: Math.round(low), wind: Math.round(wind * 2.237) }
}
