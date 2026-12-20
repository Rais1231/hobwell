import { TOWNS, townBySlug } from '@/lib/towns'

// Every place with /<trade>/<location> pages (/plumbers/reading, /electricians/buckinghamshire, /plumbers/manchester).
//   - towns: the town hubs in lib/towns.ts, matched by their exact postcode districts
//   - counties: groups of those towns, so a region can rank before each town has businesses of its own
//   - cities: matched by whole postcode area (M, LS, ...), so they work as soon as a business covers them
//
// Thin-page rule: county pages are indexed from launch. Town and city pages are noindex, and left out of the
// sitemap, until at least INDEX_MIN_LISTED checked businesses with a public record cover them for that trade.

export const INDEX_MIN_LISTED = 2

export type Region = 'south-east' | 'london' | 'midlands' | 'north' | 'south-west' | 'wales' | 'scotland'

/** Facts for local FAQs. Only add what's been checked; anything left out just doesn't show. */
export type LocalFacts = {
  /** Who handles planning and building control, as a full sentence. */
  planning: string
  conservation?: string
  housing?: string
  flood?: string
  landscape?: string
  hardWater?: boolean
}

export type Location = {
  slug: string
  name: string
  kind: 'town' | 'county' | 'city'
  /** The county (towns), nation (counties) or wider area (cities), for the eyebrow and markup. */
  within: string
  region: Region
  /** Postcode districts covered exactly (towns and counties). */
  districts: readonly { code: string; places: string }[]
  /** Whole postcode areas covered (cities), e.g. ['M'] for Manchester. */
  postcodeAreas: readonly string[]
  /** Towns a county groups. */
  children: readonly string[]
  /** The county page a town belongs to. */
  parent: string | null
  nearby: readonly string[]
  facts: LocalFacts | null
}

const BUCKS_PLANNING = 'Buckinghamshire Council handles planning and building control.'

const TOWN_FACTS: Record<string, LocalFacts> = {
  'high-wycombe': {
    planning: BUCKS_PLANNING,
    conservation: 'The town centre and several of its older streets are conservation areas.',
    housing: 'Homes range from Victorian and Edwardian terraces near the centre to large 20th-century estates on the surrounding hillsides.',
    hardWater: true,
  },
  marlow: {
    planning: BUCKS_PLANNING,
    conservation: 'Much of Marlow’s town centre is a conservation area, with many listed buildings.',
    flood: 'Parts of Marlow close to the Thames are in the river’s floodplain.',
    hardWater: true,
  },
  beaconsfield: {
    planning: BUCKS_PLANNING,
    conservation: 'Beaconsfield Old Town, along London End, Wycombe End, Aylesbury End and Shepherds Lane, is a conservation area with many listed buildings.',
    housing: 'The New Town, around the station, is mostly early 20th-century and later houses.',
    hardWater: true,
  },
  amersham: {
    planning: BUCKS_PLANNING,
    conservation: 'Old Amersham is a conservation area with many listed buildings.',
    housing: 'Amersham-on-the-Hill grew up around the railway, with many 1920s and 1930s houses.',
    hardWater: true,
  },
  aylesbury: {
    planning: BUCKS_PLANNING,
    conservation: 'The old town around the parish church and Market Square is a conservation area.',
    housing: 'Most homes are in post-war and modern estates around the historic centre.',
    hardWater: true,
  },
  maidenhead: {
    planning: 'The Royal Borough of Windsor and Maidenhead handles planning and building control.',
    conservation: 'Maidenhead has several conservation areas, including along the riverside.',
    flood: 'Parts of Maidenhead near the Thames and the York Stream are in the floodplain.',
    hardWater: true,
  },
  reading: {
    planning: 'Reading Borough Council handles planning and building control for most of the town. Some outer areas, such as Earley and Woodley, fall under Wokingham Borough Council.',
    conservation: 'Reading has several conservation areas, mostly around the town centre and its Victorian streets.',
    housing: 'Many streets are Victorian red-brick terraces, especially around the centre and east Reading.',
    flood: 'Low-lying areas along the Thames and the Kennet are at risk of flooding.',
    hardWater: true,
  },
  slough: {
    planning: 'Slough Borough Council handles planning and building control.',
    conservation: 'Slough has a small number of conservation areas.',
    housing: 'Most homes are 20th-century, including large interwar and post-war estates.',
    hardWater: true,
  },
  oxford: {
    planning: 'Oxford City Council handles planning and building control within the city.',
    conservation: 'Large parts of Oxford are conservation areas, including the city centre, Jericho and the Victorian suburb of North Oxford.',
    housing: 'Victorian terraces are common in Jericho and east Oxford, alongside larger Victorian villas in North Oxford.',
    flood: 'Areas near the Thames and the Cherwell, such as Botley Road and Osney, are at risk of flooding.',
    hardWater: true,
  },
}

const COUNTIES: readonly { slug: string; name: string; children: readonly string[]; nearby: readonly string[]; facts: LocalFacts }[] = [
  {
    slug: 'buckinghamshire',
    name: 'Buckinghamshire',
    children: ['high-wycombe', 'aylesbury', 'amersham', 'beaconsfield', 'marlow'],
    nearby: ['berkshire', 'oxfordshire'],
    facts: {
      planning: 'Buckinghamshire Council handles planning and building control for the whole county.',
      conservation: 'Most of the county’s market towns have conservation areas at their historic centres.',
      landscape: 'The Chilterns National Landscape covers much of the south of the county, where some extensions and outbuildings need planning permission that elsewhere wouldn’t.',
      hardWater: true,
    },
  },
  {
    slug: 'berkshire',
    name: 'Berkshire',
    children: ['reading', 'slough', 'maidenhead'],
    nearby: ['buckinghamshire', 'oxfordshire'],
    facts: {
      planning: 'Berkshire has no county council. Planning and building control sit with six unitary councils, including Reading, Slough and the Royal Borough of Windsor and Maidenhead.',
      flood: 'Land along the Thames, the Kennet and the Loddon floods, including parts of Reading and Maidenhead.',
      hardWater: true,
    },
  },
  {
    slug: 'oxfordshire',
    name: 'Oxfordshire',
    children: ['oxford'],
    nearby: ['buckinghamshire', 'berkshire'],
    facts: {
      planning: 'Planning is handled by the district councils: Oxford City, Cherwell, South Oxfordshire, Vale of White Horse and West Oxfordshire.',
      landscape: 'The Cotswolds and Chilterns National Landscapes both reach into the county, where some extensions and outbuildings need planning permission that elsewhere wouldn’t.',
      flood: 'Low-lying land along the Thames, the Cherwell and their tributaries floods, including parts of Oxford.',
      hardWater: true,
    },
  },
]

const CITIES: readonly { slug: string; name: string; within: string; region: Region; areas: readonly string[] }[] = [
  { slug: 'london', name: 'London', within: 'Greater London', region: 'london', areas: ['E', 'EC', 'N', 'NW', 'SE', 'SW', 'W', 'WC'] },
  { slug: 'birmingham', name: 'Birmingham', within: 'West Midlands', region: 'midlands', areas: ['B'] },
  { slug: 'manchester', name: 'Manchester', within: 'Greater Manchester', region: 'north', areas: ['M'] },
  { slug: 'leeds', name: 'Leeds', within: 'West Yorkshire', region: 'north', areas: ['LS'] },
  { slug: 'liverpool', name: 'Liverpool', within: 'Merseyside', region: 'north', areas: ['L'] },
  { slug: 'sheffield', name: 'Sheffield', within: 'South Yorkshire', region: 'north', areas: ['S'] },
  { slug: 'newcastle', name: 'Newcastle', within: 'Tyne and Wear', region: 'north', areas: ['NE'] },
  { slug: 'bristol', name: 'Bristol', within: 'South West England', region: 'south-west', areas: ['BS'] },
  { slug: 'nottingham', name: 'Nottingham', within: 'Nottinghamshire', region: 'midlands', areas: ['NG'] },
  { slug: 'leicester', name: 'Leicester', within: 'Leicestershire', region: 'midlands', areas: ['LE'] },
  { slug: 'cardiff', name: 'Cardiff', within: 'Wales', region: 'wales', areas: ['CF'] },
  { slug: 'edinburgh', name: 'Edinburgh', within: 'Scotland', region: 'scotland', areas: ['EH'] },
  { slug: 'glasgow', name: 'Glasgow', within: 'Scotland', region: 'scotland', areas: ['G'] },
]

const countySlug = (county: string) => county.toLowerCase().replace(/\s+/g, '-')

export const LOCATIONS: readonly Location[] = [
  ...COUNTIES.map((c): Location => ({
    slug: c.slug,
    name: c.name,
    kind: 'county',
    within: 'England',
    region: 'south-east',
    districts: c.children.flatMap(slug => townBySlug(slug)?.districts ?? []),
    postcodeAreas: [],
    children: c.children,
    parent: null,
    nearby: c.nearby,
    facts: c.facts,
  })),
  ...TOWNS.map((t): Location => ({
    slug: t.slug,
    name: t.name,
    kind: 'town',
    within: t.county,
    region: 'south-east',
    districts: t.districts,
    postcodeAreas: [],
    children: [],
    parent: COUNTIES.some(c => c.slug === countySlug(t.county)) ? countySlug(t.county) : null,
    nearby: t.nearby,
    facts: TOWN_FACTS[t.slug] ?? null,
  })),
  ...CITIES.map((c): Location => ({
    slug: c.slug,
    name: c.name,
    kind: 'city',
    within: c.within,
    region: c.region,
    districts: [],
    postcodeAreas: c.areas,
    children: [],
    parent: null,
    nearby: CITIES.filter(o => o.slug !== c.slug && o.region === c.region).map(o => o.slug).slice(0, 6),
    facts: null,
  })),
]

const BY_SLUG = new Map(LOCATIONS.map(l => [l.slug, l]))
export const locationBySlug = (slug: string) => BY_SLUG.get(slug.toLowerCase())

const areaOf = (district: string) => district.toUpperCase().match(/^[A-Z]+/)?.[0] ?? ''

/** Whether a postcode district (HP13, M4, SW1A) is inside a location. */
export function covers(location: Location, district: string) {
  const code = district.toUpperCase()
  return location.districts.some(d => d.code === code) || location.postcodeAreas.includes(areaOf(code))
}

export const isIndexable = (location: Location, listedCount: number) => location.kind === 'county' || listedCount >= INDEX_MIN_LISTED

/** How Hobwell's UK price guide compares here. Qualitative only: real local numbers come from quotes. */
export const REGION_PRICE_NOTE: Record<Region, string> = {
  'south-east': 'Prices across the South East usually run above the UK guide.',
  london: 'London prices usually run well above the UK guide, and parking or congestion charges are often added.',
  midlands: 'Prices here are often close to the UK guide.',
  north: 'Prices here are often close to, or a little under, the UK guide.',
  'south-west': 'Prices here are often close to the UK guide, and higher in Bristol and Bath.',
  wales: 'Prices here are often close to, or a little under, the UK guide.',
  scotland: 'Prices here are often close to the UK guide, and higher in Edinburgh.',
}

/** Where the place sits, for the page eyebrow: "Reading, Berkshire", "M postcode area". */
export function coverageLine(location: Location) {
  if (location.kind === 'city') return `${location.postcodeAreas.join(', ')} postcode ${location.postcodeAreas.length === 1 ? 'area' : 'areas'}`
  if (location.kind === 'county') return `${location.children.length} ${location.children.length === 1 ? 'town' : 'towns'} · ${location.districts.length} postcode districts`
  return location.districts.map(d => d.code).join(', ')
}
