import 'server-only'
import { publishedGuides } from '@/lib/cms'
import { locationBySlug } from '@/lib/locations'
import { townTradeBySlug } from '@/lib/towns'

// What each page's share card says, looked up from Hobwell's own pages. The card's text never comes from the URL,
// so nobody can make a Hobwell-branded image saying whatever they like: an unknown key is a 404.
//   /share/trade/<trade>               "Plumbers near you"
//   /share/trade/<trade>/<location>    "Plumbers in Buckinghamshire"
//   /share/guide/<slug>                the guide's title, with its typical price range
//   /share/page/<name>                 a fixed set of pages (no-lead-fees, and the free tools)

export type ShareCard = { kicker: string; title: string; sub: string; footer: string }

const PAGES: Record<string, ShareCard> = {
  research: {
    kicker: 'Hobwell research',
    title: 'Open data on UK home repairs',
    sub: 'Reports from public registers and Hobwell’s own data, updated daily and free to republish.',
    footer: 'hobwell.co.uk/research',
  },
  'research-trade-closures': {
    kicker: 'Hobwell research · Companies House data',
    title: 'Building trade company closures, town by town',
    sub: 'How many building-trade companies opened, closed and went into insolvency this year.',
    footer: 'See the figures at hobwell.co.uk/research/trade-closures',
  },
  'research-home-repair-prices': {
    kicker: 'Hobwell research',
    title: 'What home repairs really cost',
    sub: 'What checked professionals actually quoted homeowners, by trade.',
    footer: 'See the figures at hobwell.co.uk/research/home-repair-prices',
  },
  'no-lead-fees': {
    kicker: 'For tradespeople',
    title: 'Stop paying for leads that go nowhere',
    sub: 'Free to join. You only pay a fixed fee when a customer chooses your quote.',
    footer: 'Work out what you’d save at hobwell.co.uk/no-lead-fees',
  },
  'building-regs': {
    kicker: 'Free tool · England',
    title: 'Do I need Building Regulations approval?',
    sub: 'Pick the job to see who must do the work, and any planning catch. Under a minute.',
    footer: 'Check your job free at hobwell.co.uk/tools/building-regs',
  },
  'builder-contract': {
    kicker: 'Free tool',
    title: 'A plain-English agreement for a home job',
    sub: 'The work, price, deposit, payment and dates, written in 60 seconds. Print it or confirm it on Hobwell.',
    footer: 'Write yours free at hobwell.co.uk/tools/builder-contract',
  },
  'cis-vat-calculator': {
    kicker: 'Free tool for trades',
    title: 'CIS & VAT calculator',
    sub: 'What to invoice, what’s deducted and what you’re paid, with the reverse charge.',
    footer: 'Work it out free at hobwell.co.uk/tools/cis-vat-calculator',
  },
  'company-watch': {
    kicker: 'Free tool',
    title: 'Watch a company before you pay',
    sub: 'Get an email if Companies House shows insolvency, a strike-off proposal or overdue accounts. Checked daily.',
    footer: 'Set one up free at hobwell.co.uk/tools/company-watch',
  },
}

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

export async function shareCard(key: string[]): Promise<ShareCard | null> {
  const [kind, a, b, ...rest] = key
  if (rest.length) return null

  if (kind === 'page' && a && !b) return PAGES[a] ?? null

  if (kind === 'trade' && a) {
    const trade = townTradeBySlug(a)
    if (!trade) return null
    const location = b ? locationBySlug(b) : null
    if (b && !location) return null
    const where = location ? `in ${location.name}` : 'near you'
    return {
      kicker: location ? (location.kind === 'town' ? `${location.name}, ${location.within}` : location.name) : 'Across the UK',
      title: `Checked ${trade.plural.toLowerCase()} ${where}`,
      sub: `Up to three quotes from ${trade.plural.toLowerCase()} whose ID and insurance we’ve checked. Free to post, no booking fees.`,
      footer: `hobwell.co.uk/${trade.slug}${location ? `/${location.slug}` : ''}`,
    }
  }

  if (kind === 'guide' && a && !b) {
    const guide = (await publishedGuides()).find(g => g.slug === a)
    if (!guide) return null
    const totals = guide.data.priceTable.filter(r => !r.unit)
    const range = totals.length ? `Typical UK price ${pounds(Math.min(...totals.map(r => r.low)))}–${pounds(Math.max(...totals.map(r => r.high)))}` : ''
    return {
      kicker: guide.data.kind === 'cost-guide' ? 'Cost guide' : 'Checklist',
      title: guide.data.title,
      sub: range || guide.data.description || '',
      footer: `hobwell.co.uk/guides/${guide.slug}`,
    }
  }

  return null
}

/** The share card URL for a page, for its og:image. */
export const shareImage = (origin: string, ...key: string[]) => `${origin}/share/${key.map(encodeURIComponent).join('/')}`
