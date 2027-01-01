import 'server-only'
import { escapeHtml as e } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import { closureRate, type ClosuresReport } from '@/lib/research/closures'
import type { LocalTradesReport } from '@/lib/research/local-trades'
import { MIN_BUSINESSES, MIN_QUOTES, MIN_TRADES, type PricesReport } from '@/lib/research/prices'
import { COHORT_FROM, oneIn, pct, type SurvivalReport } from '@/lib/research/survival'
import { shareImage } from '@/lib/share-cards'

// /research on the new design (runs/2027-01-01-research-pages.md). Same data and behaviour as lib/pages/research.ts
// (kept for rollback): every figure is worked out from the live reports in lib/research/ when the page renders, and
// cached for a day. Evidence (Google UK suggestions): "construction companies gone bust 2026", "how many new
// businesses fail in the first 2 / 5 years", "construction companies in High Wycombe". Headings use those words, and
// each page says plainly that "dissolved" isn't the same as "went bust". Words: chapters 11 and 12.

const n = (x: number) => x.toLocaleString('en-GB')
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const andList = (items: string[]) => items.join(', ').replace(/, ([^,]*)$/, ' and $1')
const OGL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'
const REGISTER = 'https://find-and-update.company-information.service.gov.uk/'
const SIC = 'building-trade SIC codes (41201 to 41202 and 43110 to 43999)'
const AREA_RULE = 'Each has a registered office in one of the town’s postcode districts.'

type Crumbed = { slug: string; crumb: string; title: string; description: string; origin: string; noindex?: boolean; image?: string; jsonLd?: unknown[]; body: string }

function page(p: Crumbed) {
  const path = p.slug ? `/research/${p.slug}` : '/research'
  return shellPage({
    title: p.title,
    description: p.description,
    path,
    noindex: p.noindex,
    image: p.image ?? shareImage(p.origin, 'page', p.slug ? `research-${p.slug}` : 'research'),
    crumbs: [{ label: 'Home', href: '/' }, ...(p.slug ? [{ label: 'Research', href: '/research' }] : []), { label: p.crumb }],
    jsonLd: p.jsonLd,
    body: p.body,
  })
}

const hero = (eyebrow: string, title: string, lead: string) => `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <p class="label">${eyebrow}</p>
          <h1 id="page-title" class="h1 h1--result">${title}</h1>
          <p class="lead">${lead}</p>
        </div>
      </div>
    </section>`

const band = (inner: string, opts: { id?: string; title?: string; tint?: boolean; label?: string } = {}) => `
    <section class="section section--short${opts.tint ? ' tint' : ''}"${opts.title ? ` aria-labelledby="${opts.id}-title"` : opts.label ? ` aria-label="${opts.label}"` : ''}>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          ${opts.title ? `<h2 id="${opts.id}-title" class="h2">${opts.title}</h2>` : ''}
          ${inner}
        </div>
      </div>
    </section>`

const figures = (items: readonly (readonly [string, string])[]) =>
  `<dl class="figures">${items.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`

const bar = (value: string, share: number) =>
  `<td class="bar-cell"><span class="bar-value">${value}</span><span class="bar" aria-hidden="true"><span style="width:${Math.max(2, Math.round(share))}%"></span></span></td>`

const table = (caption: string, head: string[], rows: string, barLast = true) => `
          <div class="table-wrap">
            <table class="data-table research-table">
              <caption class="sr-only">${e(caption)}</caption>
              <thead><tr>${head.map((h, i) => `<th scope="col"${i > 0 && !(barLast && i === head.length - 1) ? ' class="num-cell"' : ''}>${h}</th>`).join('')}</tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`

const townLink = (slug: string, name: string) => `<a class="link" href="/${e(slug)}">${e(name)}</a>`
const num = (x: number | string) => `<td class="num-cell">${typeof x === 'number' ? n(x) : x}</td>`

function useThisData(slug: string, credit: string, files: { csv?: string; json?: string } = {}) {
  const downloads = [files.csv ? `<li><a class="link link-block" href="${files.csv}" download>Download the figures (CSV)</a></li>` : '', files.json ? `<li><a class="link link-block" href="${files.json}">Figures as JSON</a></li>` : ''].join('')
  return band(
    `<p>Free to quote and republish. Credit “${e(credit)}” and link to this page.</p>
          ${downloads ? `<ul class="link-list">${downloads}</ul>` : ''}
          <p>Want a local breakdown or a comment? <a class="link" href="mailto:hello@hobwell.co.uk?subject=${encodeURIComponent(`Press: research ${slug}`)}">Email us about this research</a></p>`,
    { id: 'use', title: 'Use this data', tint: true },
  )
}

const method = (paras: string[]) => band(paras.map(p => `<p>${p}</p>`).join('\n          '), { id: 'method', title: 'How we counted' })

const CHECK_LINKS = `Thinking of hiring one? <a class="link" href="/check">Check any company free</a>, or <a class="link" href="/tools/company-watch">get an email if its status changes</a>.`
const DISSOLVED_NOTE = `<strong>Closed isn’t the same as gone bust.</strong> Many owners close a company on purpose, for example when they retire. Insolvency (liquidation, administration, receivership or a voluntary arrangement) is the clearer sign a company couldn’t pay its debts.`

const dataset = (o: { name: string; description: string; url: string; temporal: string; modified: string; origin: string; csv?: string; json?: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: o.name,
  description: o.description,
  url: o.url,
  temporalCoverage: o.temporal,
  dateModified: o.modified,
  isAccessibleForFree: true,
  license: OGL,
  creator: { '@type': 'Organization', name: 'Hobwell', url: o.origin },
  isBasedOn: REGISTER,
  ...(o.csv || o.json
    ? { distribution: [o.csv ? { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: o.csv } : null, o.json ? { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: o.json } : null].filter(Boolean) }
    : {}),
})

// ---------- /research/trade-closures ----------

export function closuresPage(r: ClosuresReport, origin: string) {
  const year = r.from.slice(0, 4)
  const period = `${day(r.from)} to ${day(r.to)}`
  const towns = [...r.towns].sort((a, b) => closureRate(b) - closureRate(a) || a.name.localeCompare(b.name))
  const maxRate = Math.max(...towns.map(closureRate), 1)
  const net = r.totals.incorporated - r.totals.dissolved
  const counties = andList([...new Set(r.towns.map(t => t.county))])
  // Ties are named together, so the summary never singles out one town when two share the figure.
  const topRate = towns[0] ? closureRate(towns[0]) : 0
  const topTowns = towns.filter(t => closureRate(t) === topRate).map(t => t.name)
  const maxInsolvent = Math.max(0, ...r.towns.map(t => t.insolvent))
  const mostInsolvent = r.towns.filter(t => t.insolvent === maxInsolvent).map(t => t.name)

  const summary = [
    `${n(r.totals.dissolved)} building-trade companies closed in these ${r.towns.length} towns between ${day(r.from)} and ${day(r.to)}.`,
    `${n(r.totals.incorporated)} new ones started: ${net >= 0 ? 'a net gain' : 'a net loss'} of ${n(Math.abs(net))}.`,
    towns.length ? `${andList(topTowns)} had the highest closure rate: ${topRate} closed for every 100 still trading.` : '',
    maxInsolvent ? `${n(r.totals.insolvent)} are in insolvency right now. The most are in ${andList(mostInsolvent)} (${n(maxInsolvent)}${mostInsolvent.length > 1 ? ' each' : ''}).` : '',
  ].filter(Boolean)

  const head = (first: string) => [first, 'Still trading', 'New', 'Closed', 'In insolvency', 'Closed per 100 trading']
  const townRows = towns
    .map(t => `<tr><th scope="row">${townLink(t.slug, t.name)}</th>${num(t.active)}${num(t.incorporated)}${num(t.dissolved)}${num(t.insolvent)}${bar(String(closureRate(t)), (closureRate(t) / maxRate) * 100)}</tr>`)
    .join('')
  const groupRows = [...r.groups]
    .sort((a, b) => b.active - a.active)
    .map(g => `<tr><th scope="row">${e(g.label)}</th>${num(g.active)}${num(g.incorporated)}${num(g.dissolved)}${num(g.insolvent)}${num(closureRate(g))}</tr>`)
    .join('')

  const body = `
    ${hero(`Hobwell research · Companies House data · ${year}`, `Building companies closed in ${year}`, `Building companies that started, closed or went bust in ${r.towns.length} towns in ${e(counties)}. From Companies House, updated every day.`)}
    ${band(`${figures([
      ['Still trading', n(r.totals.active)],
      [`New in ${year}`, n(r.totals.incorporated)],
      [`Closed in ${year}`, n(r.totals.dissolved)],
      ['In insolvency now', n(r.totals.insolvent)],
    ])}
          ${summary.map(s => `<p>${e(s)}</p>`).join('')}
          <p class="small">${DISSOLVED_NOTE}</p>`, { label: 'Key figures' })}
    ${band(`${table(`Building-trade companies by town, ${period}, highest closure rate first`, head('Town'), townRows)}
          <p class="small">Highest closure rate first. “New” and “Closed” cover ${e(period)}. “Still trading” and “In insolvency” are as of ${e(day(r.generatedAt))}.</p>`, { id: 'towns', title: 'By town' })}
    ${band(table('Building-trade companies by trade across all towns', head('Trade'), groupRows, false), { id: 'trades', title: `By trade, all ${r.towns.length} towns` })}
    ${method([
      `<strong>Source:</strong> the Companies House register, read through its official advanced search on ${e(day(r.generatedAt))}. Only limited companies are on it, so sole traders and partnerships aren’t counted.`,
      `<strong>Which companies:</strong> ${SIC}. ${AREA_RULE} A registered office is often an accountant’s office or a director’s home, so it may not be where the company works.`,
      CHECK_LINKS,
    ])}
    ${useThisData('trade-closures', 'Hobwell analysis of Companies House data', { csv: '/research/trade-closures.csv', json: '/research/trade-closures.json' })}`

  return page({
    slug: 'trade-closures',
    crumb: 'Trade closures',
    title: `Building companies closed in ${year}, ${r.towns.length} towns | Hobwell research`,
    description: `${n(r.totals.dissolved)} building-trade companies closed and ${n(r.totals.insolvent)} in insolvency across ${r.towns.length} towns in ${counties} in ${year}, town by town, from Companies House. Updated daily.`,
    origin,
    jsonLd: [
      dataset({
        name: `Building trade company closures in ${counties}, ${year}`,
        description: 'Building-trade limited companies registered, dissolved and in insolvency by town, from the Companies House register.',
        url: `${origin}/research/trade-closures`,
        temporal: `${r.from}/${r.to}`,
        modified: r.generatedAt.slice(0, 10),
        origin,
        csv: `${origin}/research/trade-closures.csv`,
        json: `${origin}/research/trade-closures.json`,
      }),
    ],
    body,
  })
}

export function closuresUnavailablePage(origin: string, slug = 'trade-closures', crumb = 'Trade closures') {
  return page({
    slug,
    crumb,
    title: 'Research figures unavailable just now | Hobwell',
    description: 'We couldn’t reach the Companies House register just now.',
    origin,
    noindex: true,
    body: `${hero('Hobwell research', 'The figures can’t be shown just now', 'We couldn’t reach the Companies House register. Try again in a few minutes.')}
    ${band('<p><a class="link link-block" href="/research">See all our research</a></p>')}`,
  })
}

// ---------- /research/new-company-survival ----------

export function survivalPage(r: SurvivalReport, origin: string) {
  const t = r.totals
  const share = pct(t.closedWithin2, t.formed)
  const ratio = oneIn(t.closedWithin2, t.formed)
  const Ratio = `${ratio.charAt(0).toUpperCase()}${ratio.slice(1)}`
  const cohort = `${day(r.from)} and ${day(r.to)}`
  const towns = [...r.towns].filter(x => x.formed > 0).sort((a, b) => pct(b.closedWithin2, b.formed) - pct(a.closedWithin2, a.formed) || a.name.localeCompare(b.name))
  const max = Math.max(...towns.map(x => pct(x.closedWithin2, x.formed)), 1)
  const headline = `${Ratio} building start-ups closed within 2 years`
  const topRate = towns[0] ? pct(towns[0].closedWithin2, towns[0].formed) : 0
  const topTowns = towns.filter(x => pct(x.closedWithin2, x.formed) === topRate).map(x => x.name)

  const rows = towns
    .map(x => `<tr><th scope="row">${townLink(x.slug, x.name)}</th>${num(x.formed)}${num(x.closedWithin2)}${num(x.stillActive)}${num(x.insolventNow)}${bar(`${pct(x.closedWithin2, x.formed)}%`, (pct(x.closedWithin2, x.formed) / max) * 100)}</tr>`)
    .join('')

  const body = `
    ${hero('Hobwell research · Companies House data', 'How many building start-ups close within 2 years', `${Ratio}. ${n(t.formed)} building-trade companies started in ${r.towns.length} towns between ${e(cohort)}. ${n(t.closedWithin2)} of them (${share}%) closed within 2 years. Updated daily from the public register.`)}
    ${band(`${figures([
      ['Started', n(t.formed)],
      ['Closed within 2 years', `${n(t.closedWithin2)} (${share}%)`],
      ['Still trading today', `${n(t.stillActive)} (${pct(t.stillActive, t.formed)}%)`],
      ['In insolvency now', n(t.insolventNow)],
    ])}
          <p>${e(`${Ratio} of the building-trade companies started here since ${day(r.from)} had closed by their second birthday.`)}${topTowns.length ? ` ${e(andList(topTowns))} had the highest share (${topRate}%).` : ''}</p>
          <p><strong>What it means for your deposit:</strong> a young company can close before the job, or its guarantee, is finished. Ask how long the business has been trading, pay a deposit by card if you can, and check the company before you pay.</p>
          <div><a class="btn btn-main" href="/check">Check a company free</a></div>
          <p class="small">${DISSOLVED_NOTE} Some of these companies never traded at all.</p>`, { label: 'Key figures' })}
    ${band(table(`Building-trade companies started ${cohort} by town, highest share closed within 2 years first`, ['Town', 'Started', 'Closed within 2 years', 'Still trading', 'In insolvency now', 'Share closed within 2 years'], rows), { id: 'towns', title: 'By town' })}
    ${method([
      `<strong>Which companies:</strong> ${SIC}, started between ${e(cohort)}. ${AREA_RULE} Only companies that have had a full 2 years are counted, so the newest can’t make the figure look better.`,
      `<strong>“Closed within 2 years”</strong> means the register shows the company dissolved within 730 days of starting. Insolvency is counted separately.`,
      `<strong>Small towns, small numbers:</strong> where only a few dozen companies started, a few more or fewer closures moves the share a lot. Trust the larger towns more.`,
      `<strong>Source:</strong> the Companies House register, read through its official advanced search on ${e(day(r.generatedAt))}. Sole traders and partnerships aren’t on it.`,
    ])}
    ${useThisData('new-company-survival', 'Hobwell analysis of Companies House data', { csv: '/research/new-company-survival.csv', json: '/research/new-company-survival.json' })}`

  return page({
    slug: 'new-company-survival',
    crumb: 'New company survival',
    title: `${headline} | Hobwell`,
    description: `${share}% of building-trade companies started in ${r.towns.length} towns since ${r.from.slice(0, 4)} closed within 2 years, town by town, from Companies House. What it means for your deposit.`,
    origin,
    image: `${origin}/research/new-company-survival/og`,
    jsonLd: [
      dataset({
        name: 'New building-trade company survival by town',
        description: `Building-trade limited companies started since ${r.from.slice(0, 4)} and how many were dissolved within two years, by town, from the Companies House register.`,
        url: `${origin}/research/new-company-survival`,
        temporal: `${r.from}/${r.generatedAt.slice(0, 10)}`,
        modified: r.generatedAt.slice(0, 10),
        origin,
        csv: `${origin}/research/new-company-survival.csv`,
        json: `${origin}/research/new-company-survival.json`,
      }),
    ],
    body,
  })
}

// ---------- /research/home-repair-prices ----------

export function pricesPage(r: PricesReport, origin: string, { preview }: { preview: boolean }) {
  const rows = r.rows.filter(row => preview || row.ready)
  const max = Math.max(...rows.map(row => row.high), 1)
  const banner =
    preview && !r.ready
      ? `<p role="status" class="notice is-ask"><strong>Staff preview, not public yet.</strong> This page publishes itself once ${MIN_TRADES} trades each have at least ${MIN_QUOTES} quotes from at least ${MIN_BUSINESSES} different businesses. ${r.readyCount} of ${MIN_TRADES} so far. Until then, visitors get a “not found” page, and it isn’t in the sitemap.</p>`
      : ''
  const table = rows.length
    ? `<div class="table-wrap">
            <table class="data-table research-table">
              <caption class="sr-only">Quotes from checked businesses on Hobwell by trade, last 12 months</caption>
              <thead><tr><th scope="col">Trade</th><th scope="col" class="num-cell">Typical quote</th><th scope="col" class="num-cell">Middle half</th><th scope="col">Range</th><th scope="col" class="num-cell">Quotes</th><th scope="col" class="num-cell">Businesses</th></tr></thead>
              <tbody>${rows
                .map(row => {
                  const left = Math.round((row.low / max) * 100)
                  const width = Math.max(2, Math.round(((row.high - row.low) / max) * 100))
                  const mid = Math.round((row.median / max) * 100)
                  return `<tr><th scope="row">${e(row.service)}${row.ready ? '' : ' <span class="row-note">Not enough data yet</span>'}</th>${num(`£${n(row.median)}`)}${num(`£${n(row.low)} to £${n(row.high)}`)}<td class="bar-cell"><span class="bar bar--range" aria-hidden="true"><span style="left:${left}%;width:${width}%"></span><i style="left:${mid}%"></i></span></td>${num(row.quotes)}${num(row.businesses)}</tr>`
                })
                .join('')}</tbody>
            </table>
          </div>`
    : '<p>No quotes yet in the last 12 months.</p>'

  const body = `
    ${hero('Hobwell research · Hobwell quote data', 'What home repairs cost on Hobwell', 'What ID- and insurance-checked businesses quoted homeowners on Hobwell in the last 12 months, by trade. Updated daily.')}
    ${band(`${banner}${table}
          <p class="small">“Typical quote” is the median. “Middle half” is the range the middle 50% of quotes fell in. The bar shows that range, with a line at the median.</p>`, { id: 'prices', title: 'Quotes by trade' })}
    ${method([
      `Every quote a checked business sent a homeowner through Hobwell in the last 12 months, except quotes flagged for review. A trade only shows once it has at least ${MIN_QUOTES} quotes from at least ${MIN_BUSINESSES} different businesses, so no single business sets the figure. Jobs differ in size, so this is a guide to what people are quoted, not a price for any one job.`,
      `Got a quote already? <a class="link" href="/tools/quote-analyser#price-check">Check if it’s fair</a>, or <a class="link" href="/brief">get up to 3 quotes from checked local businesses</a>.`,
    ])}
    ${useThisData('home-repair-prices', 'Hobwell quote data')}`

  return page({
    slug: 'home-repair-prices',
    crumb: 'Home repair prices',
    title: 'What home repairs cost: real quotes | Hobwell research',
    description: 'What ID- and insurance-checked businesses quoted homeowners on Hobwell in the last 12 months, by trade: the typical quote and the middle range. Updated daily.',
    origin,
    noindex: !r.ready,
    body,
  })
}

export function notFoundPage(origin: string) {
  return page({
    slug: 'home-repair-prices',
    crumb: 'Not found',
    title: 'Page not found | Hobwell',
    description: 'This page isn’t available.',
    origin,
    noindex: true,
    body: `${hero('Hobwell research', 'This report isn’t published yet', 'It appears once there’s enough real data behind it.')}
    ${band('<p><a class="link link-block" href="/research">See all our research</a></p>')}`,
  })
}

// ---------- /research/high-wycombe-trades ----------

export function localTradesPage(r: LocalTradesReport, origin: string) {
  const area = andList(r.towns.map(t => t.name))
  const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)
  const net = r.totals.newYear - r.totals.dissolvedYear
  const biggest = [...r.groups].sort((a, b) => b.active - a.active)[0]
  const summary = [
    `${n(r.totals.active)} building companies in ${area} are still trading. ${share(r.totals.established, r.totals.active)}% have traded for 10 years or more.`,
    `In the last 12 months, ${n(r.totals.newYear)} started and ${n(r.totals.dissolvedYear)} closed: ${net >= 0 ? 'a net gain' : 'a net loss'} of ${n(Math.abs(net))}.`,
    `${n(r.totals.insolvent)} are in insolvency right now.`,
    biggest ? `The biggest trade is ${biggest.label.toLowerCase()}, with ${n(biggest.active)} active companies.` : '',
  ].filter(Boolean)

  const head = (first: string) => [first, 'Active', 'Trading 10+ years', 'New', 'Closed', 'In insolvency now']
  const cells = (f: { active: number; established: number; newYear: number; dissolvedYear: number; insolvent: number }) =>
    `${num(f.active)}${num(`${n(f.established)} (${share(f.established, f.active)}%)`)}${num(f.newYear)}${num(f.dissolvedYear)}${num(f.insolvent)}`
  const groupRows = [...r.groups].sort((a, b) => b.active - a.active).map(g => `<tr><th scope="row">${e(g.label)}</th>${cells(g)}</tr>`).join('')
  const townRows = r.towns.map(t => `<tr><th scope="row">${townLink(t.slug, t.name)}</th>${cells(t)}</tr>`).join('')
  const count = r.week.registered.length

  const week = count
    ? `<ul class="link-list research-list">${r.week.registered
        .slice(0, 20)
        .map(c => `<li><a class="link" href="/check/${e(c.number)}">${e(c.name)}</a><span class="row-note">${e(c.trade)} · ${e(c.town)} · registered ${e(day(c.registered))}</span></li>`)
        .join('')}</ul>${count > 20 ? `<p class="small">And ${n(count - 20)} more.</p>` : ''}`
    : '<p>No new building-trade companies were registered here in the last 7 days.</p>'

  const longest = r.longest.length
    ? `<ol class="link-list research-list">${r.longest
        .map(c => `<li><a class="link" href="/check/${e(c.number)}">${e(c.name)}</a><span class="row-note">${e(c.trade)} · ${e(c.town)} · trading since ${e(c.since.slice(0, 4))}</span></li>`)
        .join('')}</ol>`
    : '<p>We couldn’t confirm the filings for this list today. It’s rebuilt daily.</p>'

  const body = `
    ${hero('Hobwell research · Companies House data · updated daily', 'Building companies in High Wycombe and south Bucks', `Every building company registered in ${e(area)}. How many there are, how long they’ve traded, and which started or closed this week. From the public Companies House register.`)}
    ${band(`${figures([
      ['Active now', n(r.totals.active)],
      ['Trading 10+ years', n(r.totals.established)],
      ['New, last 12 months', n(r.totals.newYear)],
      ['Closed, last 12 months', n(r.totals.dissolvedYear)],
    ])}
          ${summary.map(s => `<p>${e(s)}</p>`).join('')}`, { label: 'Key figures' })}
    ${band(`<p>Since ${e(day(r.weekFrom))}: ${n(count)} new building ${count === 1 ? 'company' : 'companies'} started, and ${n(r.week.dissolved)} closed. A new company has no track record yet. That’s not a bad sign on its own, but check who runs it.</p>
          ${week}`, { id: 'week', title: 'This week on the register' })}
    ${band(`${table(`Building-trade companies by trade, ${area}`, head('Trade'), groupRows, false)}
          <p class="small">“New” and “Closed” cover ${e(day(r.yearFrom))} to ${e(day(r.generatedAt))}. The other columns are as of today.</p>`, { id: 'trades', title: 'By trade' })}
    ${band(table('Building-trade companies by town', head('Town'), townRows, false), { id: 'towns', title: 'By town' })}
    ${band(`<p>The ${n(r.longest.length)} oldest building companies here that are still trading. Each is up to date with its filings and has never been insolvent. We check each one on Companies House every day.</p>
          <p><strong>This isn’t a recommendation.</strong> A long record doesn’t mean good work. We haven’t checked their ID or insurance unless they’re on Hobwell.</p>
          ${longest}`, { id: 'longest', title: 'The longest-trading, with filings up to date' })}
    ${method([
      `<strong>Source:</strong> the Companies House register, read through its official advanced search on ${e(day(r.generatedAt))}. Only limited companies are on it, so sole traders and partnerships aren’t counted.`,
      `<strong>Which companies:</strong> ${SIC}. ${AREA_RULE} A registered office is often an accountant’s office or a director’s home, so it may not be where the company works.`,
      DISSOLVED_NOTE,
      `${CHECK_LINKS} For more towns, see <a class="link" href="/research/trade-closures">building companies closed this year</a>.`,
    ])}
    ${useThisData('high-wycombe-trades', 'Hobwell analysis of Companies House data')}`

  return page({
    slug: 'high-wycombe-trades',
    crumb: 'High Wycombe trades',
    title: 'Building companies in High Wycombe and south Bucks | Hobwell',
    description: `${n(r.totals.active)} active building-trade companies in ${area}, ${n(r.totals.dissolvedYear)} closed in the last 12 months, and this week’s new ones. From Companies House, updated daily.`,
    origin,
    jsonLd: [
      dataset({
        name: `Building-trade companies in ${area}`,
        description: 'Building-trade limited companies by trade and town, with new, dissolved and insolvent counts, from the Companies House register.',
        url: `${origin}/research/high-wycombe-trades`,
        temporal: `${r.yearFrom}/${r.generatedAt.slice(0, 10)}`,
        modified: r.generatedAt.slice(0, 10),
        origin,
      }),
    ],
    body,
  })
}

// ---------- /research ----------

export function researchIndexPage(origin: string, { pricesLive }: { pricesLive: boolean }) {
  const item = (href: string, title: string, text: string, source: string) =>
    `<li class="stack gap-1"><a class="link h3" href="${href}">${e(title)}</a><p>${e(text)}</p><p class="small">${e(source)}</p></li>`
  const body = `
    ${hero('Hobwell research', 'Open data on building companies and home repairs', 'Reports from public records and our own data. Updated every day. Free to quote and share, if you credit us and link here.')}
    ${band(`<ul class="research-index">
            ${item('/research/high-wycombe-trades', 'Building companies in High Wycombe and south Bucks', 'Every building company on the register in High Wycombe, Marlow, Beaconsfield and Amersham. By trade, new and closed this week, and the oldest.', 'Companies House data')}
            ${item('/research/trade-closures', 'How many building companies closed this year', 'Building companies that started, closed or went bust this year, town by town.', 'Companies House data')}
            ${item('/research/new-company-survival', 'How many new building companies close within 2 years', `Of the building companies started since ${COHORT_FROM.slice(0, 4)}, how many closed within 2 years, town by town.`, 'Companies House data')}
            ${pricesLive ? item('/research/home-repair-prices', 'What home repairs cost', 'What checked businesses quoted for jobs on Hobwell, by trade.', 'Hobwell quote data') : ''}
          </ul>`, { id: 'reports', title: 'Reports' })}
    ${useThisData('research', 'Hobwell analysis of Companies House data')}`
  return page({ slug: '', crumb: 'Research', title: 'Research: open data on building companies | Hobwell', description: 'Hobwell’s open data on UK building-trade companies and home repair prices, updated daily and free to republish.', origin, body })
}
