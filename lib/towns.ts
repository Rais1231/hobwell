// Towns and trades with their own landing pages (/high-wycombe and /high-wycombe/plumbers).
// Add a town here, then a route folder for it under app/, and its pages and sitemap entries follow.

export type Town = {
  slug: string
  name: string
  county: string
  /** Postcode districts the town page covers. Businesses listed for any of these show on its pages. */
  districts: readonly { code: string; places: string }[]
}

export const TOWNS: readonly Town[] = [
  {
    slug: 'high-wycombe',
    name: 'High Wycombe',
    county: 'Buckinghamshire',
    districts: [
      { code: 'HP10', places: 'Tylers Green, Loudwater, Flackwell Heath' },
      { code: 'HP11', places: 'Town centre, Wycombe Marsh' },
      { code: 'HP12', places: 'Booker, Sands, Castlefield' },
      { code: 'HP13', places: 'Downley, Totteridge, Terriers' },
      { code: 'HP14', places: 'West Wycombe, Stokenchurch, Naphill' },
      { code: 'HP15', places: 'Hazlemere, Holmer Green, Widmer End' },
    ],
  },
]

export const townBySlug = (slug: string) => TOWNS.find(town => town.slug === slug) ?? null

// Typical UK prices for a single visit with standard parts. The same figures as the "Is this quote fair?" tool on
// public/hobwell/tools.html, which can't import this file: change both together.
export const PRICE_GUIDE = [
  { job: 'Leaking or dripping tap', low: 95, high: 175, group: 'plumbing' },
  { job: 'Leaking pipe or joint', low: 100, high: 200, group: 'plumbing' },
  { job: 'Blocked sink, bath or shower', low: 80, high: 150, group: 'plumbing' },
  { job: 'Toilet running or not flushing', low: 90, high: 170, group: 'plumbing' },
  { job: 'Boiler losing pressure', low: 90, high: 180, group: 'heating' },
  { job: 'Boiler service', low: 75, high: 120, group: 'heating' },
  { job: 'Radiator cold, noisy or leaking', low: 85, high: 180, group: 'heating' },
  { job: 'No heating or hot water', low: 120, high: 300, group: 'heating' },
  { job: 'Fuse box keeps tripping', low: 90, high: 200, group: 'electrical' },
  { job: 'Socket or switch not working', low: 70, high: 140, group: 'electrical' },
  { job: 'New double socket', low: 90, high: 180, group: 'electrical' },
  { job: 'Light fitting replaced', low: 60, high: 130, group: 'electrical' },
  { job: 'Door won’t latch or close', low: 60, high: 120, group: 'handyman' },
  { job: 'Lock repair or replacement', low: 80, high: 180, group: 'handyman' },
  { job: 'Gutters cleared (semi-detached house)', low: 70, high: 150, group: 'outside' },
  { job: 'Fence panel replaced (one panel)', low: 100, high: 200, group: 'outside' },
] as const

export type TownTrade = {
  slug: string
  /** The Hobwell service businesses list, used to find who covers this trade. */
  service: string
  /** The trade name the homepage hands to the brief page, so the brief starts in the right place. */
  briefTrade: string
  plural: string
  singular: string
  group: (typeof PRICE_GUIDE)[number]['group']
  intro: string
  example: string
  /** What Hobwell checks on top of ID and insurance, in plain words. Must match requirementsFor in lib/credentials. */
  extraCheck: string | null
}

export const TOWN_TRADES: readonly TownTrade[] = [
  {
    slug: 'plumbers',
    service: 'Plumbing',
    briefTrade: 'Plumbing',
    plural: 'Plumbers',
    singular: 'plumber',
    group: 'plumbing',
    intro: 'Dripping taps, leaks under the sink, toilets that won’t stop running and new fittings.',
    example: 'Our kitchen tap keeps dripping, even when it’s turned off. Please check and repair it.',
    extraCheck: 'Gas Safe registration too, if the job involves gas.',
  },
  {
    slug: 'heating-engineers',
    service: 'Heating',
    briefTrade: 'Heating',
    plural: 'Heating engineers',
    singular: 'heating engineer',
    group: 'heating',
    intro: 'Boiler services, boilers losing pressure, cold radiators and no heating or hot water.',
    example: 'Our combi boiler keeps losing pressure and needs topping up every few days. Please find the cause.',
    extraCheck: 'Gas Safe registration for gas boilers, OFTEC for oil and HETAS for wood burners, checked against the register.',
  },
  {
    slug: 'electricians',
    service: 'Electrical',
    briefTrade: 'Electrical',
    plural: 'Electricians',
    singular: 'electrician',
    group: 'electrical',
    intro: 'Fuse boxes that keep tripping, sockets and switches, new sockets and light fittings.',
    example: 'A ceiling light in the hallway flickers on and off. Please find the cause and fix it.',
    extraCheck: 'Membership of an electrical competent person scheme, checked with the scheme.',
  },
  {
    slug: 'handymen',
    service: 'Handyman',
    briefTrade: 'Not specified',
    plural: 'Handymen',
    singular: 'handyman',
    group: 'handyman',
    intro: 'Doors that won’t close, locks, shelves, flat-pack and the small jobs on your list.',
    example: 'Our back door won’t latch properly and sticks at the top. Please adjust or repair it.',
    extraCheck: null,
  },
  {
    slug: 'gardeners',
    service: 'Gardening & fencing',
    briefTrade: 'Gardening',
    plural: 'Gardeners and fencers',
    singular: 'gardener or fencer',
    group: 'outside',
    intro: 'Fence panels, gutters, hedges and getting an overgrown garden back under control.',
    example: 'One fence panel blew down in the wind and the post is loose. Please replace the panel and fix the post.',
    extraCheck: null,
  },
]

export const townTradeBySlug = (slug: string) => TOWN_TRADES.find(trade => trade.slug === slug) ?? null
export const pricesFor = (group: TownTrade['group']) => PRICE_GUIDE.filter(item => item.group === group)
