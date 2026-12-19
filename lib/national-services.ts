// UK-wide landing pages for professional services small businesses hire (/accountants, /web-developers).
// Same layout as the town pages (lib/pages/town.ts), but for any UK postcode, written for sole traders and small
// firms. Briefs still go to professionals who cover the customer's postcode district, like every Hobwell brief.

export type NationalService = {
  slug: string
  /** The Hobwell service businesses list (lib/credentials SERVICES), used to find who offers it. */
  service: string
  plural: string
  singular: string
  heading: string
  intro: string
  example: string
  /** What Hobwell checks on top of ID and insurance, in plain words. Must match lib/credentials. */
  extraCheck: string
  /** A guide for small businesses, not a quote. "unit" follows the price, e.g. "a month". */
  prices: readonly { job: string; low: number; high: number; unit?: string }[]
  pricesNote: string
  faqs: readonly [string, string][]
}

export const NATIONAL_SERVICES: readonly NationalService[] = [
  {
    slug: 'accountants',
    service: 'Accounting & tax',
    plural: 'Accountants',
    singular: 'accountant',
    heading: 'Accountants for sole traders and small businesses',
    intro: 'Self-assessment, year-end accounts, VAT, payroll and bookkeeping, and getting ready for Making Tax Digital.',
    example: 'I’m a self-employed photographer and need my 2025–26 self-assessment tax return done, plus help setting up bookkeeping for Making Tax Digital.',
    extraCheck: 'Professional body membership, such as ICAEW, ACCA or AAT, checked against the body’s public directory when the accountant holds one, and shown on their quote.',
    prices: [
      { job: 'Self-assessment tax return, sole trader', low: 200, high: 450 },
      { job: 'Self-assessment tax return, one rental property', low: 250, high: 500 },
      { job: 'Year-end accounts and corporation tax return, micro limited company', low: 800, high: 1800 },
      { job: 'VAT return', low: 75, high: 200, unit: 'a quarter' },
      { job: 'Making Tax Digital quarterly update, sole trader', low: 40, high: 100, unit: 'a quarter' },
      { job: 'Bookkeeping, small business', low: 100, high: 350, unit: 'a month' },
      { job: 'Payroll, up to 5 employees', low: 30, high: 80, unit: 'a month' },
    ],
    pricesNote: 'Typical UK fees for straightforward small-business work. More transactions, several income sources, late filing or catching up on old years usually cost more. Many accountants offer a fixed monthly fee covering the lot.',
    faqs: [
      ['How much does an accountant cost for a sole trader?', 'For a straightforward self-assessment tax return, typical UK fees run from about £200 to £450. Bookkeeping, VAT and Making Tax Digital updates are usually priced separately or bundled into a monthly fee. Describe what you need and compare up to three quotes side by side.'],
      ['Do I need an accountant for Making Tax Digital?', 'Not necessarily, but many sole traders and landlords choose one. From 6 April 2026, if your self-employment and property income is over £50,000 you must keep digital records and send HMRC quarterly updates using compatible software. The threshold falls to £30,000 from April 2027. An accountant can set up the software and send the updates for you.'],
      ['How does Hobwell check accountants?', 'Every accountant’s ID and insurance are checked before they receive a brief, and a limited company must be active on Companies House, read automatically every day. Accountants can also add their professional body membership, such as ICAEW, ACCA or AAT, which we check against that body’s public directory and show on their quote.'],
      ['What are blind quotes?', 'You compare up to three quotes on price, checked credentials and track record, without names or branding, so a great independent accountant isn’t outshone by a big marketing budget. Your own name and number stay private until you choose.'],
      ['What does it cost to post a brief?', 'Nothing. Posting is free and nothing is agreed until you choose. The accountant you choose pays Hobwell one fixed fee, never a share of the work. There are no per-lead fees, for you or for them.'],
    ],
  },
  {
    slug: 'web-developers',
    service: 'Web development / AI / software',
    plural: 'Web developers',
    singular: 'web developer',
    heading: 'Web developers for small businesses',
    intro: 'New websites, online shops, redesigns, booking and quote forms, hosting and updates, and AI tools for your site.',
    example: 'We’re a 6-person plumbing firm and need a 5-page website with a quote request form, set up so it shows on Google for our area.',
    extraCheck: 'Limited companies must be active on Companies House, read automatically every day.',
    prices: [
      { job: 'One-page website or landing page', low: 500, high: 1500 },
      { job: 'Small business website, about 5 pages', low: 1500, high: 4000 },
      { job: 'Online shop, up to 50 products', low: 3000, high: 9000 },
      { job: 'Redesign of an existing website', low: 1200, high: 3500 },
      { job: 'Booking or quote request form added to a site', low: 250, high: 800 },
      { job: 'AI chat assistant for your website', low: 800, high: 3000 },
      { job: 'Hosting, updates and security', low: 30, high: 120, unit: 'a month' },
    ],
    pricesNote: 'Typical UK prices from independent developers and small studios. Custom design, copywriting, photography, many integrations or a large product catalogue usually cost more. Ask what’s included after launch.',
    faqs: [
      ['How much does a small business website cost in the UK?', 'A simple site of about five pages typically costs £1,500 to £4,000 from an independent developer or small studio, and an online shop more. Hosting and updates are usually extra, often £30 to £120 a month. Describe what you need and compare up to three quotes side by side.'],
      ['How does Hobwell check web developers?', 'Every developer’s ID and insurance are checked before they receive a brief, and a limited company must be active on Companies House, read automatically every day. We don’t grade design skill: compare their quotes, prices and track records, and ask each one for examples of past work before you choose.'],
      ['Who owns the website and domain?', 'Agree it in writing before work starts: you should own your domain name, your content and, ideally, the code and hosting account. Our free home work agreement tool works for this too, and you can lock the agreed scope, price and dates with your developer on Hobwell.'],
      ['What are blind quotes?', 'You compare up to three quotes on price, checked credentials and track record, without names or branding, so a talented independent developer isn’t outshone by slick marketing. Your own name and number stay private until you choose.'],
      ['What does it cost to post a brief?', 'Nothing. Posting is free and nothing is agreed until you choose. The developer you choose pays Hobwell one fixed fee, never a share of the project. There are no per-lead fees, for you or for them.'],
    ],
  },
]

export const nationalServiceBySlug = (slug: string) => NATIONAL_SERVICES.find(s => s.slug === slug) ?? null
