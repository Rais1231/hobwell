import { townBySlug } from '@/lib/towns'

// Local guides for /<trade>/<location> pages. A page with a guide has enough of its own content to be indexed before
// Hobwell has businesses listed there (the thin-page rule in lib/locations.ts, app/sitemap.ts).
// Rewritten 31 Dec 2026 from scratch (runs/2026-12-31-town-pages.md): each section answers a question people in these
// towns search (Google UK suggestions) and every fact comes from the official source linked under it. No wording from
// the earlier guides. External links open in a new tab; internal links stay on Hobwell.

export type GuideLink = { href: string; label: string }
export type GuideSection = { heading: string; paragraphs: string[]; points?: string[]; links?: GuideLink[] }
export type LocalGuide = {
  heading: string
  intro: string
  description: string
  sections: GuideSection[]
  faqs: [string, string][]
}

const SRC = {
  buildingRegs: { href: 'https://www.gov.uk/building-regulations-approval', label: 'GOV.UK: Building regulations approval' },
  schemes: { href: 'https://www.gov.uk/guidance/competent-person-scheme-current-schemes-and-how-schemes-are-authorised', label: 'GOV.UK: Competent person schemes' },
  bucksControl: { href: 'https://www.buckinghamshire.gov.uk/planning-and-building-control/building-control/', label: 'Buckinghamshire Council: Building control' },
  eicr: { href: 'https://www.gov.uk/government/publications/electrical-safety-standards-in-the-private-rented-sector-guidance-for-landlords-tenants-and-local-authorities/guide-for-landlords-electrical-safety-standards-in-the-private-rented-sector', label: 'GOV.UK: Electrical safety standards for landlords' },
  electricalRegister: { href: 'https://www.electricalcompetentperson.co.uk/', label: 'Electrical competent person register' },
  powerCut: { href: 'https://www.powercut105.com/', label: '105: the power cut line' },
  pipes: { href: 'https://www.ofwat.gov.uk/households/supply-and-standards/supply-pipes/', label: 'Ofwat: Responsibility for pipes' },
  affinity: { href: 'https://www.affinitywater.co.uk/my-water/water-quality', label: 'Affinity Water: water quality by postcode' },
  thames: { href: 'https://www.thameswater.co.uk/help/water-and-waste-help/water-quality/check-your-water-quality', label: 'Thames Water: check your water quality' },
  watersafe: { href: 'https://www.watersafe.org.uk/', label: 'WaterSafe: approved plumbers' },
  gasSafe: { href: 'https://www.gassaferegister.co.uk/', label: 'Gas Safe Register' },
  gasEmergency: { href: 'https://www.nationalgas.com/safety-and-emergencies', label: 'National Gas: safety and emergencies' },
  hseLandlords: { href: 'https://www.hse.gov.uk/gas/landlords/index.htm', label: 'HSE: Landlords’ gas safety' },
  heatPumpGrant: { href: 'https://www.gov.uk/apply-boiler-upgrade-scheme', label: 'GOV.UK: Boiler Upgrade Scheme' },
  waste: { href: 'https://environment.data.gov.uk/public-register/view/search-waste-carriers-brokers', label: 'Environment Agency: waste carrier register' },
} satisfies Record<string, GuideLink>

const BUILDING_RULES: GuideLink = { href: '/tools/building-regs', label: 'Does your job need building regulations approval?' }
const LANDLORD_DATES: GuideLink = { href: '/tools/landlord-compliance', label: 'Work out when your landlord checks are due' }

type TownFacts = { name: string; districts: string }

function facts(slug: string): TownFacts {
  const town = townBySlug(slug)
  if (!town) throw new Error(`Local guide for unknown town: ${slug}`)
  const codes = town.districts.map(d => d.code)
  return { name: town.name, districts: codes.length > 1 ? `${codes[0]} to ${codes[codes.length - 1]}` : codes[0] ?? '' }
}

// Searched: "electrician high wycombe", "emergency electrician marlow", "eicr landlord how often", "do i need building
// regs for…", "how to check an electrician is qualified uk".
function electricians(t: TownFacts): LocalGuide {
  return {
    heading: `Hiring an electrician in ${t.name}`,
    intro: `Which jobs need sign-off, how to check an electrician is registered, and what landlords must do, for homes in ${t.districts}.`,
    description: `Electricians in ${t.name} (${t.districts}): which jobs need building regulations sign-off, how to check registration, landlord electrical checks, typical prices and checked quotes.`,
    sections: [
      {
        heading: 'Does the job need building regulations sign-off?',
        paragraphs: [
          `Some electrical work in homes must meet building regulations. An electrician registered with a government-approved competent person scheme, such as NICEIC (Certsure) or NAPIT, can sign it off themselves. If they aren’t registered, you apply to Buckinghamshire Council’s building control before the work starts.`,
        ],
        links: [SRC.buildingRegs, SRC.schemes, SRC.bucksControl, BUILDING_RULES],
      },
      {
        heading: 'How to check an electrician is registered',
        paragraphs: [`Search their name or postcode on the electrical competent person register. It covers every approved electrical scheme in one place.`],
        points: ['Ask which scheme they’re registered with before you agree a price.', 'Ask which certificate you’ll get at the end, and keep it with your house papers.'],
        links: [SRC.electricalRegister],
      },
      {
        heading: `Renting out a home in ${t.name}?`,
        paragraphs: [`Landlords must have the electrics in a rented home checked at least every 5 years by a qualified person, and give tenants proof of the check.`],
        links: [SRC.eicr, LANDLORD_DATES],
      },
    ],
    faqs: [
      [`How do I check an electrician in ${t.name} is registered?`, `Search their name or postcode on the electrical competent person register, which covers every government-approved electrical scheme, such as NICEIC and NAPIT.`],
      [`How often do landlords in ${t.name} need an electrical check?`, `At least every 5 years, by a qualified person, and tenants must be given proof of the check. That’s the rule for rented homes across England.`],
    ],
  }
}

// Searched: "plumber high wycombe", "plumbers high wycombe prices", "high wycombe water hardness", "high wycombe water
// supplier", "who is responsible for water pipes in garden", "emergency plumber beaconsfield".
function plumbers(t: TownFacts): LocalGuide {
  return {
    heading: `Hiring a plumber in ${t.name}`,
    intro: `Who fixes which pipe, how hard your water is, and how to check a plumber, for homes in ${t.districts}.`,
    description: `Plumbers in ${t.name} (${t.districts}): who is responsible for which water pipe, checking your water hardness, approved plumbers, typical prices and checked quotes.`,
    sections: [
      {
        heading: 'Who fixes which water pipe?',
        paragraphs: [
          `Your water company looks after the mains and the pipe up to your property boundary, usually where its stop-tap is. The supply pipe from there into your home, and everything inside, is yours to fix. A pipe shared with neighbours is a joint responsibility. Ask your water company whether it helps with supply pipe repairs.`,
        ],
        links: [SRC.pipes],
      },
      {
        heading: 'How hard is your water?',
        paragraphs: [`Your water bill names your supplier. Each supplier’s website shows the hardness for your postcode, which helps you decide whether a softener or a scale reducer is worth asking a plumber about.`],
        links: [SRC.affinity, SRC.thames],
      },
      {
        heading: 'How to check a plumber',
        paragraphs: [
          `There’s no legal register for plumbers. WaterSafe lists approved plumbers. Some bathroom and water work falls under building regulations: plumbers in a competent person scheme, such as APHC, can sign it off themselves. Anything involving gas needs a Gas Safe registered engineer.`,
        ],
        links: [SRC.watersafe, SRC.schemes, SRC.gasSafe],
      },
    ],
    faqs: [
      [`Who fixes a leaking water pipe in my garden in ${t.name}?`, `Usually you do. The supply pipe from your boundary into the house is the homeowner’s responsibility. The water company is responsible for its mains and the pipe up to your boundary, often marked by its stop-tap.`],
      [`How do I find out how hard the water is in ${t.name}?`, `Your water bill names your supplier, and its website shows the hardness for your postcode.`],
    ],
  }
}

// Searched: "boiler service high wycombe", "boiler repair marlow", "boiler replacement high wycombe", "oil boiler
// service high wycombe", "how to check a gas safe engineer", "heating engineer beaconsfield".
function heatingEngineers(t: TownFacts): LocalGuide {
  return {
    heading: `Boiler service, repair or replacement in ${t.name}`,
    intro: `How to check the engineer, what a new boiler needs, and what landlords must do each year, for homes in ${t.districts}.`,
    description: `Heating engineers in ${t.name} (${t.districts}): checking Gas Safe registration, new boiler sign-off, oil boilers, landlord gas checks, heat pump grants and checked quotes.`,
    sections: [
      {
        heading: 'Check the engineer is Gas Safe registered',
        paragraphs: [`Anyone working on a gas boiler, fire or hob must be on the Gas Safe Register. Ask for their licence card and check the number on the register, including that it covers the work, such as boilers.`],
        links: [SRC.gasSafe],
      },
      {
        heading: 'A new boiler needs sign-off',
        paragraphs: [
          `Fitting a new boiler must meet building regulations. A Gas Safe registered engineer signs off a gas boiler themselves. For an oil boiler, look for an engineer in a scheme such as OFTEC. Otherwise you apply to Buckinghamshire Council’s building control.`,
        ],
        links: [SRC.schemes, SRC.bucksControl],
      },
      {
        heading: 'Thinking about a heat pump?',
        paragraphs: [`The Boiler Upgrade Scheme can pay part of the cost of replacing a gas, oil, electric or LPG system with a heat pump or biomass boiler, in England and Wales.`],
        links: [SRC.heatPumpGrant],
      },
      {
        heading: 'Landlords: a gas safety check every year',
        paragraphs: [`Landlords must have gas appliances in a rented home checked by a Gas Safe registered engineer every year and give tenants a copy of the record.`],
        links: [SRC.hseLandlords, LANDLORD_DATES],
      },
    ],
    faqs: [
      [`How do I check a heating engineer in ${t.name} is Gas Safe registered?`, `Ask for their Gas Safe licence card and check the number on the Gas Safe Register, including that it covers the work you need, such as boilers.`],
      [`Does a new boiler in ${t.name} need building regulations approval?`, `It must meet building regulations, but a Gas Safe registered engineer signs off a gas boiler themselves, so you don’t apply to the council. Without one, you apply to Buckinghamshire Council’s building control.`],
    ],
  }
}

// Searched: "handyman high wycombe prices", "local handyman high wycombe", "how to find a handyman for small jobs",
// "how to check a handyman license".
function handymen(t: TownFacts): LocalGuide {
  return {
    heading: `Hiring a handyman in ${t.name}`,
    intro: `What a handyman can and can’t do, and the one check people miss, for homes in ${t.districts}.`,
    description: `Handymen in ${t.name} (${t.districts}): what to check, jobs that need a registered trade, waste removal rules, typical prices and checked quotes.`,
    sections: [
      {
        heading: 'There’s no licence for handymen',
        paragraphs: [`No register covers general odd jobs, so ask for proof of public liability insurance, and check their company record if they have one.`],
      },
      {
        heading: 'Some jobs need a registered trade',
        paragraphs: [`Gas work needs a Gas Safe registered engineer. Electrical work that falls under building regulations needs a registered electrician, or an application to Buckinghamshire Council’s building control.`],
        links: [SRC.gasSafe, SRC.electricalRegister, BUILDING_RULES],
      },
      {
        heading: 'Taking rubbish away?',
        paragraphs: [`Anyone who takes your waste away must be a registered waste carrier. Check their number on the Environment Agency’s register: you can be fined if your waste is dumped.`],
        links: [SRC.waste],
      },
    ],
    faqs: [
      [`Does a handyman in ${t.name} need a licence?`, `No licence covers general odd jobs, so ask for proof of insurance. Gas work still needs a Gas Safe engineer, and anyone taking your waste away must be a registered waste carrier.`],
    ],
  }
}

const BUILDERS: Record<string, (t: TownFacts) => LocalGuide> = { electricians, plumbers, 'heating-engineers': heatingEngineers, handymen }

/** The pages with a guide. Only add one with something genuinely useful to say about this trade in this place. */
const GUIDED = [
  'electricians/high-wycombe', 'plumbers/high-wycombe', 'heating-engineers/high-wycombe', 'handymen/high-wycombe',
  'electricians/beaconsfield', 'plumbers/beaconsfield', 'heating-engineers/beaconsfield',
  'electricians/marlow', 'plumbers/marlow', 'heating-engineers/marlow',
] as const

const GUIDES: Record<string, LocalGuide> = Object.fromEntries(
  GUIDED.map(key => {
    const [trade, town] = key.split('/')
    return [key, BUILDERS[trade](facts(town))]
  }),
)

export const localGuideFor = (tradeSlug: string, locationSlug: string): LocalGuide | null => GUIDES[`${tradeSlug}/${locationSlug}`] ?? null
