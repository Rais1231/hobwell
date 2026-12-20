import 'server-only'
import { allListed, listedIn } from '@/lib/local-data'
import { INDEX_MIN_LISTED, locationBySlug } from '@/lib/locations'
import { TOWNS, type Town } from '@/lib/towns'

// Which towns' local companies are in the indexed /check set. High Wycombe is always in (Town.curatedCompanies);
// any other Hobwell town joins automatically once INDEX_MIN_LISTED checked, listed businesses cover it: the same
// rule that makes its trade and town pages indexable (lib/locations.ts). Indexing follows real coverage, so the
// company pages appear where Hobwell can actually help, and the sitemap and IndexNow follow on their own.

const CACHE_MS = 10 * 60 * 1000
let cache: { at: number; towns: Town[] } | null = null

export async function curatedTowns(): Promise<Town[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.towns
  const records = await allListed()
  const towns = TOWNS.filter(town => {
    if (town.curatedCompanies) return true
    const location = locationBySlug(town.slug)
    return Boolean(location && listedIn(records, location).length >= INDEX_MIN_LISTED)
  })
  cache = { at: Date.now(), towns }
  return towns
}

/** Postcode districts of every curated town. */
export async function coveredDistricts() {
  return new Set((await curatedTowns()).flatMap(town => town.districts.map(d => d.code)))
}
