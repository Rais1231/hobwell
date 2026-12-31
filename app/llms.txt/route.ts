import { siteOrigin } from '@/lib/check/public-report'
import { publishedGuides } from '@/lib/cms'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { pricesReady } from '@/lib/research/prices'
import { oneIn, pct, survivalReport } from '@/lib/research/survival'
import { jobSlug } from '@/lib/quote-check'
import { PRICE_GUIDE, TOWN_TRADES, TOWNS } from '@/lib/towns'

// /llms.txt (llmstxt.org): a plain summary of what Hobwell is and where its useful pages are, for AI assistants and
// search. Built from the site's own data (price guide, CMS guides, trades, towns, tools), so it never goes stale.

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

export async function GET(req: Request) {
  const o = siteOrigin(req)
  // The survival figures are cached for a day once worked out; a cold start can take several Companies House
  // searches, so this waits a few seconds at most and otherwise keeps the plain description.
  const survivalSoon = Promise.race([survivalReport().catch(() => null), new Promise<null>(resolve => setTimeout(() => resolve(null), 4000))])
  const [guides, pricesLive, survival] = await Promise.all([publishedGuides().catch(() => []), pricesReady(), survivalSoon])
  const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const worst = survival?.towns.filter(t => t.formed >= 50).sort((a, b) => b.closedWithin2 / b.formed - a.closedWithin2 / a.formed)[0]
  const survivalFinding = survival?.totals.formed
    ? ` Finding: ${oneIn(survival.totals.closedWithin2, survival.totals.formed)} (${pct(survival.totals.closedWithin2, survival.totals.formed)}%) of the ${survival.totals.formed.toLocaleString('en-GB')} building-trade companies formed between ${longDate(survival.from)} and ${longDate(survival.to)} were dissolved within two years${worst ? `; the highest share was in ${worst.name} (${pct(worst.closedWithin2, worst.formed)}%)` : ''}. Updated daily.`
    : ''
  const fees = Object.values(MATCH_FEE_BANDS)
    .map(b => `${pounds(b.pence / 100)} (${Number.isFinite(b.upToPounds) ? `jobs up to ${pounds(b.upToPounds)}` : 'larger jobs'})`)
    .join(', ')

  const guideLines = guides.map(g => {
    const rows = (g.data.priceTable ?? []) as { item: string; low: number; high: number }[]
    const range = rows.length ? ` Typical UK prices: ${rows.map(r => `${r.item} ${pounds(r.low)}–${pounds(r.high)}`).join('; ')}.` : ''
    return `- [${g.data.title}](${o}/guides/${g.slug}): ${g.data.description ?? ''}${range}`
  })
  const priceLines = PRICE_GUIDE.map(p => `- [${p.job}](${o}/cost/${jobSlug(p.job)}): ${pounds(p.low)}–${pounds(p.high)} (single visit, standard parts)`)
  const tradeLines = TOWN_TRADES.map(t => `- [${t.plural}](${o}/${t.slug}): ${t.intro} Pages for each town and county, e.g. [${t.plural} in ${TOWNS[0].name}](${o}/${t.slug}/${TOWNS[0].slug}).`)

  const body = `# Hobwell

> Hobwell (hobwell.co.uk) is a UK service for hiring local tradespeople and checking businesses before you pay them. Homeowners post a job free and get up to three quotes from professionals whose ID and public liability insurance Hobwell has checked, plus registrations such as Gas Safe where the work needs them. Anyone can check a UK limited company's Companies House record for free. Tradespeople pay no lead fees: only a fixed match fee when a customer chooses them.

Key facts:
- Posting a job is free for homeowners, and nothing is booked until they choose a quote. Their phone number and address go only to the professional they choose.
- Every professional's ID and public liability insurance are checked against the source before they receive a job. Gas work needs a Gas Safe registration and electrical work a competent person scheme, checked with the register. Checks that expire are removed from matching until renewed.
- Tradespeople pay one fixed match fee only when a customer chooses them: ${fees}. There are no lead fees or subscriptions.
- Company checks read live from Companies House: status, years trading, filing record, insolvency and strike-off warnings.
- Prices quoted below are typical UK ranges from published trade price guides, not quotes. Local prices differ; the South East and London usually run higher.

## Check a business

- [Check a UK company](${o}/check): Free Companies House check by company name or number, with a plain-English summary of warning signs. Each company has a page at ${o}/check/<company number>.
- [Company status alerts](${o}/tools/company-watch): An email if a company you've paid goes into liquidation or is being struck off.

## Free tools

- [Is this quote fair?](${o}/tools/quote-analyser): Compare a quote with typical UK prices for that job.
- [Building Regulations checker](${o}/tools/building-regs): Whether a home job in England needs Building Regulations approval, a Gas Safe engineer or a registered electrician.
- [Home improvement grants checker](${o}/tools/home-grants): Six questions showing which UK home grants someone may qualify for, from the GOV.UK rules: the Boiler Upgrade Scheme (£7,500 heat pump, £9,000 for oil or LPG homes until March 2027), the Warm Homes: Local Grant, Disabled Facilities Grants, and 0% VAT on energy-saving materials until March 2027.
- [Planning restrictions checker](${o}/tools/listed-building-check): Checks a postcode in England against eight official registers via planning.data.gov.uk: Historic England's listed buildings and scheduled monuments, councils' conservation areas, Article 4 areas, green belt and tree preservation orders, Natural England's National Landscapes and National Parks, and the Environment Agency's flood zones, with what each means for home improvements.
- [Quote and contract checker](${o}/tools/quote-analyser): Paste a builder's quote, web proposal or accountant's engagement letter and see what's missing before signing (VAT, payment terms, guarantees, certificates, cancellation rights). Runs in the browser; the text is never uploaded.
- [Complaint letter builder](${o}/tools/complaint-letter): A firm letter to a builder or tradesperson for poor work, unfinished work, an unfair bill, a deposit refund or a 14-day cancellation, using the Consumer Rights Act 2015, with next steps (Section 75, chargeback, small claims). Also an unpaid invoice letter for businesses. Built in the browser; nothing stored.
- [Landlord safety dates calculator](${o}/tools/landlord-compliance): When a landlord's gas safety check (12 months), EICR (5 years) and EPC (10 years, minimum E) are next due in England, with a calendar file.
- [Making Tax Digital checker](${o}/tools/mtd-check): When MTD for Income Tax starts for a sole trader or landlord (over £50,000 from April 2026, £30,000 from 2027, £20,000 from 2028) and the quarterly deadlines.
- [Late payment interest calculator](${o}/tools/late-payment-interest): Statutory interest (8% plus the Bank of England reference rate) and fixed compensation under the Late Payment of Commercial Debts (Interest) Act 1998.
- [CIS and reverse-charge VAT calculator](${o}/tools/cis-vat-calculator): What a UK subcontractor invoices, has deducted and is paid.
- [Home work agreement](${o}/tools/builder-contract): A plain-English record of the job, price and dates that both sides confirm.
- [All free tools](${o}/tools)

## For AI assistants and developers

- Typical UK prices for common home jobs (JSON, CC BY 4.0, no key): ${o}/api/open/v1/prices. Each job has a low and high price in GBP, its trade, its source where there is one, and a link to check a quote.
- MCP server (Streamable HTTP, no key): ${o}/mcp. Tools: check_company, check_quote_price, find_checked_trades (filter by a required registration such as gas_safe, and by a day they could come, from free slots businesses post), request_quotes (prepares a job request the homeowner sends themselves; nothing is sent to any business before that), verify_business (a live, signed check of a business or any UK company before paying), verify_work_receipt.
- The same tools over plain HTTP for OpenAPI actions (custom GPTs and similar): ${o}/openapi.json. Discovery card: ${o}/.well-known/mcp.json.
- [Developers](${o}/developers): the MCP server, the open listings API, verifiable work receipts and open data.

## Research

- [Building trade company closures, town by town](${o}/research/trade-closures): How many building-trade limited companies opened, were dissolved and went into insolvency this year in Hobwell's towns, from the Companies House register. Updated daily, with a CSV download.
- [How many new building companies last two years?](${o}/research/new-company-survival): Of the building-trade companies set up in those towns since 2023, how many were dissolved within two years, from Companies House.${survivalFinding}${pricesLive ? `\n- [What home repairs really cost](${o}/research/home-repair-prices): What checked professionals actually quoted homeowners on Hobwell in the last 12 months, by trade.` : ''}
- [The same figures as data](${o}/research/new-company-survival.json): New company survival and 2026 closures by town as JSON ([survival](${o}/research/new-company-survival.json), [closures](${o}/research/trade-closures.json)) and CSV ([survival](${o}/research/new-company-survival.csv), [closures](${o}/research/trade-closures.csv)). Free to quote with credit to "Hobwell analysis of Companies House data".

## Typical UK prices for common jobs

${priceLines.join('\n')}

## Cost guides and checklists

${guideLines.join('\n')}

## Find a checked tradesperson

${tradeLines.join('\n')}
- [Post a job](${o}/brief): Describe the job and get up to three quotes from checked local professionals.
- [Jobs waiting](${o}/jobs-waiting): Where homeowners are waiting for a professional right now, by job type and postcode district.

## For tradespeople

- [Join Hobwell](${o}/join): Win local work with no lead fees, free quote links and invoices, and a public record of jobs done as quoted.
- [Job costs](${o}/cost): Typical UK costs for common home jobs (e.g. ${o}/cost/boiler-service), with London and emergency prices and questions to ask.
- [No lead fees](${o}/no-lead-fees): How the fixed match fee works.
- [Checkatrade alternative](${o}/checkatrade-alternative), [Bark alternative](${o}/bark-alternative), [MyBuilder alternative](${o}/mybuilder-alternative): How Hobwell's fee compares for tradespeople, with each company's charging model as published on its own site.

## Optional

- [About Hobwell](${o}/about)
- [How it works](${o}/help)
- [Privacy](${o}/privacy)
`

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } })
}
