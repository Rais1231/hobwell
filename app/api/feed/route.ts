import { publishedGuides } from '@/lib/cms'
import { quoteJobs } from '@/lib/quote-check'

// Everything on Hobwell in one list, for the homepage feed: guides (from the CMS), fair prices (the shared
// quote-jobs list) and the free tools. Public content only.

type Topic = 'heating' | 'plumbing' | 'electrics' | 'outside' | 'building' | 'home' | 'trades'
type FeedItem = { type: 'guide' | 'price' | 'tool'; title: string; text: string; href: string; figure: string; label: string; topic: Topic }

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

const TRADE_LABEL: Record<string, string> = { plumbing: 'Plumbing', heating: 'Heating', electrical: 'Electrics', glazing: 'Windows & doors', handyman: 'Around the house', outside: 'Outside', roofing: 'Roofing' }

const TRADE_TOPIC: Record<string, Topic> = { plumbing: 'plumbing', heating: 'heating', electrical: 'electrics', glazing: 'building', handyman: 'home', outside: 'outside', roofing: 'outside' }

function guideTopic(tags: readonly string[]): Topic {
  const t = tags.join(' ').toLowerCase()
  if (/heating|boiler|gas|air conditioning/.test(t)) return 'heating'
  if (/plumbing|pipe/.test(t)) return 'plumbing'
  if (/electric|eicr|consumer unit|rewire/.test(t)) return 'electrics'
  if (/gutter|roof|garden|hedge|tree/.test(t)) return 'outside'
  if (/building|extension|loft|window|planning/.test(t)) return 'building'
  return 'home'
}

const TOOLS: FeedItem[] = [
  { type: 'tool', title: 'Is this quote fair?', text: 'Check a price against typical local costs, and get the questions to ask.', href: '/tools#tool-quote', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'Home emergency card', text: 'Where to turn everything off and who to call, on one card for the fridge.', href: '/tools#tool-home-card', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'Quote and contract checker', text: 'Paste a quote and see what’s missing before you sign: VAT, payment terms, guarantees and certificates.', href: '/tools/quote-analyser', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'Complaint letter builder', text: 'A firm letter for poor or unfinished work, an unfair bill or a deposit back, using your consumer rights.', href: '/tools/complaint-letter', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'Building Regulations checker', text: 'Whether a job needs approval, a Gas Safe engineer or a registered electrician, and any planning catch.', href: '/tools/building-regs', figure: '', label: 'Free tool', topic: 'building' },
  { type: 'tool', title: 'Company status alerts', text: 'An email if a company holding your deposit goes into insolvency or is being struck off.', href: '/tools/company-watch', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'Home work agreement', text: 'The job, price, payment and dates in plain English, with a record you both confirm.', href: '/tools/builder-contract', figure: '', label: 'Free tool', topic: 'building' },
  { type: 'tool', title: 'Listed building & conservation area checker', text: 'Check your postcode against the official registers, and what it means for windows and extensions.', href: '/tools/listed-building-check', figure: '', label: 'Free tool', topic: 'building' },
  { type: 'tool', title: 'Landlord safety dates', text: 'When your gas safety check, EICR and EPC are next due, with calendar reminders. For England.', href: '/tools/landlord-compliance', figure: '', label: 'Free tool', topic: 'home' },
  { type: 'tool', title: 'CIS & VAT calculator for trades', text: 'What to invoice, what’s deducted and what you’re paid, with the reverse charge.', href: '/tools/cis-vat-calculator', figure: '', label: 'For trades', topic: 'trades' },
  { type: 'tool', title: 'Making Tax Digital checker', text: 'When MTD for Income Tax starts for you as a sole trader or landlord, and your quarterly deadlines.', href: '/tools/mtd-check', figure: '', label: 'For trades', topic: 'trades' },
  { type: 'tool', title: 'Late payment interest calculator', text: 'What you can claim when another business pays you late: statutory interest and fixed compensation.', href: '/tools/late-payment-interest', figure: '', label: 'For trades', topic: 'trades' },
]

/** Round-robin by type, so the feed reads as a mix rather than one block of guides, then one block of prices. */
function interleave(groups: FeedItem[][]) {
  const out: FeedItem[] = []
  const pattern = [0, 1, 2, 1, 0, 1]
  const queues = groups.map(g => [...g])
  while (queues.some(q => q.length)) for (const i of pattern) { const next = queues[i].shift(); if (next) out.push(next) }
  return out
}

export async function GET() {
  const [guides, jobs] = await Promise.all([publishedGuides().catch(() => []), quoteJobs()])

  const guideItems: FeedItem[] = guides.map(g => {
    const d = g.data as { title: string; description?: string; kind?: string; tags?: string[]; priceTable?: { low: number; high: number }[] }
    const row = d.priceTable?.[0]
    return {
      type: 'guide',
      title: d.title.replace(/\s*\(20\d\d\)\s*$/, ''),
      text: d.description ?? '',
      href: `/guides/${g.slug}`,
      figure: d.kind === 'cost-guide' && row ? `${pounds(row.low)}–${pounds(row.high)}` : '',
      label: d.kind === 'cost-guide' ? 'Cost guide' : 'Checklist',
      topic: guideTopic(d.tags ?? []),
    }
  })

  const priceItems: FeedItem[] = jobs.map(j => ({
    type: 'price',
    title: j.name,
    text: `${TRADE_LABEL[j.trade] ?? 'Home'} · typical UK price, ${j.low >= 400 ? 'supplied and fitted' : 'single visit with standard parts'}. Been quoted? Check it here.`,
    href: `/quote-check?job=${encodeURIComponent(j.slug)}`,
    figure: `${pounds(j.low)}–${pounds(j.high)}`,
    label: 'Fair price',
    topic: TRADE_TOPIC[j.trade] ?? 'home',
  }))

  const items = interleave([guideItems, priceItems, TOOLS])
  return Response.json({ items }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' } })
}
