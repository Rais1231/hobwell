import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { closureRate, type ClosuresReport } from '@/lib/research/closures'
import { MIN_BUSINESSES, MIN_QUOTES, MIN_TRADES, type PricesReport } from '@/lib/research/prices'
import type { LocalTradesReport } from '@/lib/research/local-trades'
import { oneIn, pct, type SurvivalReport } from '@/lib/research/survival'
import { shareImage } from '@/lib/share-cards'

// /research: Hobwell's open data reports. Every number is computed from live data when the page renders (and cached),
// and every chart is plain HTML bars, so nothing needs updating by hand.

const n = (x: number) => x.toLocaleString('en-GB')
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const th = 'py-3 pr-4 text-left font-normal'
const td = 'py-3 pr-4 tabular-nums'

async function researchPage(meta: { slug: string; title: string; description: string; origin: string; noindex?: boolean; crumb: string; jsonLd?: unknown[]; image?: string }, body: string) {
  const template = await loadTemplate('town')
  const path = meta.slug ? `/research/${meta.slug}` : '/research'
  const crumbs = [{ name: 'Home', href: '/', path: '/' }, ...(meta.slug ? [{ name: 'Research', href: '/research', path: '/research' }] : []), { name: meta.crumb, path }]
  return renderPage(
    template,
    {
      title: meta.title,
      description: meta.description,
      url: `${meta.origin}${path}`,
      noindex: meta.noindex,
      image: meta.image ?? shareImage(meta.origin, 'page', meta.slug ? `research-${meta.slug}` : 'research'),
      jsonLd: [breadcrumbLd(meta.origin, crumbs.map(c => ({ name: c.name, path: c.path }))), ...(meta.jsonLd ?? [])],
    },
    `${breadcrumbs(crumbs)}<div class="flex flex-col gap-10 pb-12 pt-2">${body}</div>`,
  )
}

function useThisData(slug: string, csv: string | null, json: string | null = null) {
  return `
        <aside aria-labelledby="use-title" class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="use-title" class="text-base font-normal tracking-tight">Use this data</h2>
          <p class="max-w-3xl text-[15px] leading-relaxed text-[#465245]">Free to quote and republish. Please credit <span class="text-[#263E34]">“Hobwell analysis of Companies House data”</span> with a link to this page. For a local breakdown or a comment, email <a href="mailto:hello@hobwell.co.uk?subject=${encodeURIComponent(`Press: research ${slug}`)}" class="${link}">hello@hobwell.co.uk</a>.</p>
          ${csv || json ? `<div class="flex flex-wrap gap-x-5 gap-y-2">${csv ? `<a href="${csv}" class="${quiet}" download>${icon('download', 16)}Download the figures (CSV)</a>` : ''}${json ? `<a href="${json}" class="${quiet}">${icon('braces', 16)}The same figures as JSON</a>` : ''}</div>` : ''}
        </aside>`
}

// ---------- /research/trade-closures ----------

export async function closuresPage(r: ClosuresReport, origin: string) {
  const period = `${day(r.from)} to ${day(r.to)}`
  const year = r.from.slice(0, 4)
  const towns = [...r.towns].sort((a, b) => closureRate(b) - closureRate(a) || a.name.localeCompare(b.name))
  const maxRate = Math.max(...towns.map(closureRate), 1)
  const top = towns[0]
  const net = r.totals.incorporated - r.totals.dissolved
  const andList = (items: string[]) => items.join(', ').replace(/, ([^,]*)$/, ' and $1')
  const counties = andList([...new Set(r.towns.map(t => t.county))])
  // Ties are named together, so the summary never singles out one town when two share the figure.
  const topRate = top ? closureRate(top) : 0
  const topRateTowns = towns.filter(t => closureRate(t) === topRate).map(t => t.name)
  const maxInsolvent = Math.max(0, ...r.towns.map(t => t.insolvent))
  const mostInsolvent = r.towns.filter(t => t.insolvent === maxInsolvent).map(t => t.name)

  const summary = [
    `Across ${r.towns.length} towns in ${counties}, ${n(r.totals.dissolved)} building-trade companies were dissolved between ${day(r.from)} and ${day(r.to)}, and ${n(r.totals.incorporated)} new ones were set up: a net ${net >= 0 ? 'gain' : 'loss'} of ${n(Math.abs(net))}.`,
    top ? `${andList(topRateTowns)} had the highest closure rate: ${topRate} dissolved for every 100 still trading.` : '',
    maxInsolvent ? `${n(r.totals.insolvent)} are in liquidation, administration or another insolvency process right now, the most in ${andList(mostInsolvent)} (${n(maxInsolvent)}${mostInsolvent.length > 1 ? ' each' : ''}).` : '',
  ].filter(Boolean)

  const figures = [
    ['Still trading', r.totals.active],
    [`New in ${year}`, r.totals.incorporated],
    [`Dissolved in ${year}`, r.totals.dissolved],
    ['In insolvency now', r.totals.insolvent],
  ] as const

  const townRows = towns
    .map(t => {
      const rate = closureRate(t)
      return `<tr class="border-b border-[#DDE2D5]">
              <th scope="row" class="${th}"><a href="/${t.slug}" class="${link}">${escapeHtml(t.name)}</a></th>
              <td class="${td} text-right">${n(t.active)}</td>
              <td class="${td} text-right">${n(t.incorporated)}</td>
              <td class="${td} text-right">${n(t.dissolved)}</td>
              <td class="${td} text-right">${n(t.insolvent)}</td>
              <td class="py-3"><div class="flex items-center gap-3"><span class="w-10 shrink-0 text-right tabular-nums">${rate}</span><span aria-hidden="true" class="relative block h-2 min-w-24 flex-1 rounded-full bg-[#F0F3E9]"><span class="absolute inset-y-0 left-0 rounded-full bg-[#929E73]" style="width:${Math.max(2, Math.round((rate / maxRate) * 100))}%"></span></span></div></td>
            </tr>`
    })
    .join('')

  const groupRows = [...r.groups]
    .sort((a, b) => b.active - a.active)
    .map(g => `<tr class="border-b border-[#DDE2D5]"><th scope="row" class="${th}">${escapeHtml(g.label)}</th><td class="${td} text-right">${n(g.active)}</td><td class="${td} text-right">${n(g.incorporated)}</td><td class="${td} text-right">${n(g.dissolved)}</td><td class="${td} text-right">${n(g.insolvent)}</td><td class="${td} text-right">${closureRate(g)}</td></tr>`)
    .join('')

  const head = (first: string) =>
    `<thead><tr class="border-b border-[#DDE2D5] text-sm text-[#465245]"><th scope="col" class="${th}">${first}</th><th scope="col" class="${th} text-right">Still trading</th><th scope="col" class="${th} text-right">New</th><th scope="col" class="${th} text-right">Dissolved</th><th scope="col" class="${th} text-right">Insolvency</th><th scope="col" class="${th}">Dissolved per 100 trading</th></tr></thead>`

  const body = `
        ${header(`Hobwell research · Companies House data · ${year}`, `Building trade company closures in ${counties}, ${year}`, `How many building-trade limited companies opened, closed and went into insolvency in ${year} in ${r.towns.length} towns, from the public Companies House register. Updated daily.`)}

        <section aria-label="Key figures" class="flex flex-col gap-6">
          <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#DDE2D5] bg-[#DDE2D5] lg:grid-cols-4">
            ${figures.map(([label, value]) => `<div class="flex flex-col gap-1 bg-[#FFFFFF] p-5"><dt class="text-sm text-[#465245]">${escapeHtml(label)}</dt><dd class="text-3xl font-normal tabular-nums tracking-tight text-[#263E34]">${n(value)}</dd></div>`).join('')}
          </dl>
          <div class="flex max-w-3xl flex-col gap-3 text-pretty text-[15px] leading-relaxed text-[#263E34]">${summary.map(s => `<p>${escapeHtml(s)}</p>`).join('')}</div>
        </section>

        <section aria-labelledby="towns-title" class="flex flex-col gap-4">
          <h2 id="towns-title" class="text-xl font-normal tracking-tight">By town</h2>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[40rem] text-[15px]">
              <caption class="sr-only">Building-trade companies by town, ${escapeHtml(period)}, highest closure rate first</caption>
              ${head('Town')}
              <tbody>${townRows}</tbody>
            </table>
          </div>
          <p class="text-sm text-[#465245]">Highest closure rate first. “New” and “Dissolved” cover ${escapeHtml(period)}; “Still trading” and “Insolvency” are as of ${escapeHtml(day(r.generatedAt))}.</p>
        </section>

        <section aria-labelledby="trades-title" class="flex flex-col gap-4">
          <h2 id="trades-title" class="text-xl font-normal tracking-tight">By trade, all ${r.towns.length} towns</h2>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[40rem] text-[15px]">
              <caption class="sr-only">Building-trade companies by trade across all towns</caption>
              ${head('Trade')}
              <tbody>${groupRows}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="method-title" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#465245] sm:p-6">
          <h2 id="method-title" class="text-base font-normal tracking-tight text-[#263E34]">How we counted</h2>
          <p><span class="text-[#263E34]">Source:</span> the Companies House register, read through its official advanced search on ${escapeHtml(day(r.generatedAt))}. Only limited companies are on the register: sole traders and partnerships aren’t counted.</p>
          <p><span class="text-[#263E34]">Which companies:</span> building-trade SIC codes (41201–41202 and 43110–43999), with a registered office in one of each town’s postcode districts. A registered office is often an accountant’s or a director’s home, so it may not be where the company works.</p>
          <p><span class="text-[#263E34]">Dissolved isn’t the same as failed.</span> Many owners close a company voluntarily, for example on retiring or going self-employed. Insolvency (liquidation, administration, receivership or a voluntary arrangement) is the clearer sign that a company couldn’t pay its debts.</p>
          <p>Thinking of hiring one? <a href="/check" class="${link}">Check any company free</a>, or <a href="/tools/company-watch" class="${link}">get an email if its status changes</a>.</p>
        </section>

        ${useThisData('trade-closures', '/research/trade-closures.csv', '/research/trade-closures.json')}`

  return researchPage(
    {
      slug: 'trade-closures',
      crumb: 'Trade closures',
      title: `Building trade company closures in ${counties}, ${year} — Hobwell research`,
      description: `${n(r.totals.dissolved)} building-trade companies dissolved and ${n(r.totals.insolvent)} in insolvency across ${r.towns.length} towns in ${counties} in ${year}, town by town, from Companies House data. Updated daily.`,
      origin,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: `Building trade company closures in ${counties}, ${year}`,
          description: `Building-trade limited companies registered, dissolved and in insolvency by town, from the Companies House register.`,
          url: `${origin}/research/trade-closures`,
          temporalCoverage: `${r.from}/${r.to}`,
          dateModified: r.generatedAt.slice(0, 10),
          isAccessibleForFree: true,
          license: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
          creator: { '@type': 'Organization', name: 'Hobwell', url: origin },
          isBasedOn: 'https://find-and-update.company-information.service.gov.uk/',
          distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${origin}/research/trade-closures.csv` }, { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${origin}/research/trade-closures.json` }],
        },
      ],
    },
    body,
  )
}

export function closuresCsv(r: ClosuresReport) {
  const lines = [
    `# Hobwell analysis of Companies House data, ${r.from} to ${r.to}. Building-trade SIC codes 41201-41202 and 43110-43999, by registered office postcode district.`,
    'section,name,still_trading,new,dissolved,insolvency_now,dissolved_per_100_trading',
    ...r.towns.map(t => ['town', t.name, t.active, t.incorporated, t.dissolved, t.insolvent, closureRate(t)].join(',')),
    ...r.groups.map(g => ['trade', `"${g.label}"`, g.active, g.incorporated, g.dissolved, g.insolvent, closureRate(g)].join(',')),
    ['total', 'All towns', r.totals.active, r.totals.incorporated, r.totals.dissolved, r.totals.insolvent, closureRate(r.totals)].join(','),
  ]
  return lines.join('\n') + '\n'
}

export function survivalCsv(r: SurvivalReport) {
  const share = (t: { formed: number; closedWithin2: number }) => (t.formed ? ((t.closedWithin2 / t.formed) * 100).toFixed(1) : '')
  const lines = [
    `# Hobwell analysis of Companies House data. Building-trade limited companies (SIC 41201-41202, 43110-43999) incorporated ${r.from} to ${r.to}, by registered office postcode district. "closed_within_2_years" = dissolved within 730 days of incorporation. Generated ${r.generatedAt.slice(0, 10)}.`,
    'section,name,formed,closed_within_2_years,share_closed_within_2_years_pct,still_active,insolvency_now',
    ...r.towns.map(t => ['town', `"${t.name}"`, t.formed, t.closedWithin2, share(t), t.stillActive, t.insolventNow].join(',')),
    ['total', 'All towns', r.totals.formed, r.totals.closedWithin2, share(r.totals), r.totals.stillActive, r.totals.insolventNow].join(','),
  ]
  return lines.join('\n') + '\n'
}

export async function closuresUnavailablePage(origin: string) {
  return researchPage(
    { slug: 'trade-closures', crumb: 'Trade closures', title: 'Building trade company closures — Hobwell research', description: 'Building-trade company closures by town, from Companies House data.', origin, noindex: true },
    `${header('Hobwell research', 'Building trade company closures', 'We couldn’t reach the Companies House register just now, so the figures can’t be shown. Please try again in a few minutes.')}`,
  )
}

// ---------- /research/new-company-survival ----------

export async function survivalPage(r: SurvivalReport, origin: string) {
  const t = r.totals
  const share = pct(t.closedWithin2, t.formed)
  const ratio = oneIn(t.closedWithin2, t.formed)
  const cohort = `${day(r.from)} and ${day(r.to)}`
  const towns = [...r.towns].filter(x => x.formed > 0).sort((a, b) => pct(b.closedWithin2, b.formed) - pct(a.closedWithin2, a.formed) || a.name.localeCompare(b.name))
  const max = Math.max(...towns.map(x => pct(x.closedWithin2, x.formed)), 1)
  const headline = `${ratio.charAt(0).toUpperCase()}${ratio.slice(1)} new building companies closed within two years`
  const topRate = towns[0] ? pct(towns[0].closedWithin2, towns[0].formed) : 0
  const topTowns = towns.filter(x => pct(x.closedWithin2, x.formed) === topRate).map(x => x.name)
  const andList = (items: string[]) => items.join(', ').replace(/, ([^,]*)$/, ' and $1')

  const rows = towns
    .map(x => {
      const rate = pct(x.closedWithin2, x.formed)
      return `<tr class="border-b border-[#DDE2D5]">
              <th scope="row" class="${th}"><a href="/${x.slug}" class="${link}">${escapeHtml(x.name)}</a></th>
              <td class="${td} text-right">${n(x.formed)}</td>
              <td class="${td} text-right">${n(x.closedWithin2)}</td>
              <td class="${td} text-right">${n(x.stillActive)}</td>
              <td class="${td} text-right">${n(x.insolventNow)}</td>
              <td class="py-3"><div class="flex items-center gap-3"><span class="w-12 shrink-0 text-right tabular-nums">${rate}%</span><span aria-hidden="true" class="relative block h-2 min-w-24 flex-1 rounded-full bg-[#F0F3E9]"><span class="absolute inset-y-0 left-0 rounded-full bg-[#929E73]" style="width:${Math.max(2, Math.round((rate / max) * 100))}%"></span></span></div></td>
            </tr>`
    })
    .join('')

  const body = `
        ${header('Hobwell research · Companies House data', headline, `Of the ${n(t.formed)} building-trade limited companies set up in ${r.towns.length} towns between ${escapeHtml(cohort)}, ${n(t.closedWithin2)} (${share}%) were dissolved within two years of being formed. Updated daily from the public register.`)}

        <section aria-label="Key figures" class="flex flex-col gap-6">
          <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#DDE2D5] bg-[#DDE2D5] lg:grid-cols-4">
            ${(
              [
                ['Set up', n(t.formed)],
                ['Closed within 2 years', `${n(t.closedWithin2)} (${share}%)`],
                ['Still trading today', `${n(t.stillActive)} (${pct(t.stillActive, t.formed)}%)`],
                ['In insolvency now', n(t.insolventNow)],
              ] as const
            )
              .map(([label, value]) => `<div class="flex flex-col gap-1 bg-[#FFFFFF] p-5"><dt class="text-sm text-[#465245]">${escapeHtml(label)}</dt><dd class="text-2xl font-normal tabular-nums tracking-tight text-[#263E34] sm:text-3xl">${escapeHtml(value)}</dd></div>`)
              .join('')}
          </dl>
          <div class="flex max-w-3xl flex-col gap-3 text-pretty text-[15px] leading-relaxed text-[#263E34]">
            <p>${escapeHtml(`${ratio.charAt(0).toUpperCase()}${ratio.slice(1)} of the building-trade companies formed in these towns since the start of 2023 had already been dissolved by their second birthday.`)}${topTowns.length ? ` ${escapeHtml(andList(topTowns))} had the highest share (${topRate}%).` : ''}</p>
            <p>For homeowners, the lesson is about deposits: a young company can be gone before the job, or its guarantee, is finished. Ask how long a business has been trading, pay deposits by card where you can, and check the company before you pay.</p>
          </div>
          <p><a href="/check" class="${button}">${icon('search', 16)}Check a company free</a></p>
        </section>

        <section aria-labelledby="stowns-title" class="flex flex-col gap-4">
          <h2 id="stowns-title" class="text-xl font-normal tracking-tight">By town</h2>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[40rem] text-[15px]">
              <caption class="sr-only">Building-trade companies formed ${escapeHtml(cohort)} by town, highest share closed within two years first</caption>
              <thead><tr class="border-b border-[#DDE2D5] text-sm text-[#465245]"><th scope="col" class="${th}">Town</th><th scope="col" class="${th} text-right">Set up</th><th scope="col" class="${th} text-right">Closed within 2 years</th><th scope="col" class="${th} text-right">Still trading</th><th scope="col" class="${th} text-right">Insolvency now</th><th scope="col" class="${th}">Share closed within 2 years</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="smethod-title" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#465245] sm:p-6">
          <h2 id="smethod-title" class="text-base font-normal tracking-tight text-[#263E34]">How we counted</h2>
          <p><span class="text-[#263E34]">Which companies:</span> building-trade limited companies (SIC 41201–41202 and 43110–43999) incorporated between ${escapeHtml(cohort)}, with a registered office in one of each town’s postcode districts. Only companies that have had a full two years are counted, so the newest ones can’t flatter the figure.</p>
          <p><span class="text-[#263E34]">“Closed within two years”</span> means the register shows the company dissolved within 730 days of being formed. Most dissolutions are voluntary, and some of these companies will never have traded at all, so this isn’t a count of businesses that went bust. Insolvency (liquidation, administration and similar) is counted separately.</p>
          <p><span class="text-[#263E34]">Small towns, small numbers:</span> where only a few dozen companies were set up, a handful more or fewer closures moves the share a lot, so compare the larger towns with more confidence.</p>
          <p><span class="text-[#263E34]">Source:</span> the Companies House register, read through its official advanced search on ${escapeHtml(day(r.generatedAt))}. Sole traders and partnerships aren’t on the register.</p>
        </section>

        ${useThisData('new-company-survival', '/research/new-company-survival.csv', '/research/new-company-survival.json')}`

  return researchPage(
    {
      slug: 'new-company-survival',
      crumb: 'New company survival',
      title: `${headline} (${r.to.slice(0, 4)} data) — Hobwell research`,
      description: `${share}% of building-trade companies set up in ${r.towns.length} towns since 2023 were dissolved within two years, town by town, from Companies House data. What it means for your deposit.`,
      origin,
      image: `${origin}/research/new-company-survival/og`,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: 'New building-trade company survival by town',
          description: 'Building-trade limited companies formed since 2023 and how many were dissolved within two years, by town, from the Companies House register.',
          url: `${origin}/research/new-company-survival`,
          temporalCoverage: `${r.from}/${r.generatedAt.slice(0, 10)}`,
          dateModified: r.generatedAt.slice(0, 10),
          isAccessibleForFree: true,
          license: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
          creator: { '@type': 'Organization', name: 'Hobwell', url: origin },
          distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${origin}/research/new-company-survival.csv` }, { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${origin}/research/new-company-survival.json` }],
          isBasedOn: 'https://find-and-update.company-information.service.gov.uk/',
        },
      ],
    },
    body,
  )
}

// ---------- /research/home-repair-prices ----------

export async function pricesPage(r: PricesReport, origin: string, { preview }: { preview: boolean }) {
  const rows = r.rows.filter(row => preview || row.ready)
  const max = Math.max(...rows.map(row => row.high), 1)
  const banner = preview && !r.ready
    ? `<p role="status" class="flex items-start gap-2 rounded-xl border border-[#EFE2C8] bg-[#FAF0DF] p-4 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('eye-off', 16, 'mt-1')}<span><strong class="font-medium">Staff preview, not public yet.</strong> This page publishes itself once ${MIN_TRADES} trades each have at least ${MIN_QUOTES} quotes from at least ${MIN_BUSINESSES} different businesses. ${r.readyCount} of ${MIN_TRADES} so far. Until then visitors get a “not found” page and it isn’t in the sitemap.</span></p>`
    : ''
  const table = rows.length
    ? `<div class="overflow-x-auto">
            <table class="w-full min-w-[40rem] text-[15px]">
              <caption class="sr-only">Quotes from checked professionals on Hobwell by trade, last 12 months</caption>
              <thead><tr class="border-b border-[#DDE2D5] text-sm text-[#465245]"><th scope="col" class="${th}">Trade</th><th scope="col" class="${th} text-right">Typical quote</th><th scope="col" class="${th} text-right">Middle half</th><th scope="col" class="${th}">Range</th><th scope="col" class="${th} text-right">Quotes</th><th scope="col" class="${th} text-right">Businesses</th></tr></thead>
              <tbody>${rows
                .map(row => {
                  const left = Math.round((row.low / max) * 100)
                  const width = Math.max(2, Math.round(((row.high - row.low) / max) * 100))
                  const mid = Math.round((row.median / max) * 100)
                  return `<tr class="border-b border-[#DDE2D5]${row.ready ? '' : ' text-[#465245]'}">
                <th scope="row" class="${th}">${escapeHtml(row.service)}${row.ready ? '' : ' <span class="text-xs">(not enough data yet)</span>'}</th>
                <td class="${td} text-right">£${n(row.median)}</td>
                <td class="${td} text-right">£${n(row.low)}–£${n(row.high)}</td>
                <td class="w-48 py-3 pr-4"><span aria-hidden="true" class="relative block h-2 rounded-full bg-[#F0F3E9]"><span class="absolute inset-y-0 rounded-full bg-[#929E73]" style="left:${left}%;width:${width}%"></span><span class="absolute -top-1 h-4 w-0.5 bg-[#244B3D]" style="left:${mid}%"></span></span></td>
                <td class="${td} text-right">${n(row.quotes)}</td>
                <td class="${td} text-right">${n(row.businesses)}</td>
              </tr>`
                })
                .join('')}</tbody>
            </table>
          </div>`
    : `<p class="rounded-xl border border-dashed border-[#DDE2D5] p-5 text-[15px] text-[#465245]">No quotes yet in the last 12 months.</p>`

  const body = `
        ${header('Hobwell research · Hobwell quote data', 'What home repairs really cost: quotes from checked professionals', 'What ID- and insurance-checked professionals actually quoted homeowners on Hobwell in the last 12 months, by trade. Updated daily.')}
        ${banner}
        <section aria-labelledby="prices-title" class="flex flex-col gap-4">
          <h2 id="prices-title" class="text-xl font-normal tracking-tight">Quotes by trade</h2>
          ${table}
          <p class="text-sm text-[#465245]">“Typical quote” is the median. “Middle half” is the range the central 50% of quotes fell in. The bar shows that range, with a line at the median.</p>
        </section>
        <section aria-labelledby="pmethod-title" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#465245] sm:p-6">
          <h2 id="pmethod-title" class="text-base font-normal tracking-tight text-[#263E34]">How we counted</h2>
          <p>Every quote a checked professional sent a homeowner through Hobwell in the last 12 months, except quotes flagged for review. A trade is only shown once it has at least ${MIN_QUOTES} quotes from at least ${MIN_BUSINESSES} different businesses, so no single business sets the figure. Jobs differ in size, so these are a guide to what people are quoted, not a price for any one job.</p>
          <p>Got a quote already? <a href="/quote-check" class="${link}">Check if it’s fair</a>, or <a href="/brief" class="${link}">get up to three quotes from checked local professionals</a>.</p>
        </section>
        ${useThisData('home-repair-prices', null).replace('Hobwell analysis of Companies House data', 'Hobwell quote data')}`

  return researchPage(
    {
      slug: 'home-repair-prices',
      crumb: 'Home repair prices',
      title: 'What home repairs really cost: quotes from checked professionals — Hobwell research',
      description: 'What ID- and insurance-checked professionals actually quoted homeowners on Hobwell in the last 12 months, by trade: typical quote and middle range. Updated daily.',
      origin,
      noindex: !r.ready,
    },
    body,
  )
}

export async function notFoundPage(origin: string) {
  return researchPage(
    { slug: 'home-repair-prices', crumb: 'Not found', title: 'Page not found — Hobwell', description: 'This page isn’t available.', origin, noindex: true },
    `${header('Hobwell research', 'This report isn’t published yet', 'It will appear once there’s enough real data behind it.')}<p><a href="/research" class="${button}">See our research</a></p>`,
  )
}

// ---------- /research/high-wycombe-trades ----------

export async function localTradesPage(r: LocalTradesReport, origin: string) {
  const towns = r.towns.map(t => t.name)
  const area = towns.join(', ').replace(/, ([^,]*)$/, ' and $1')
  const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)
  const net = r.totals.newYear - r.totals.dissolvedYear
  const biggest = [...r.groups].sort((a, b) => b.active - a.active)[0]
  const summary = [
    `${n(r.totals.active)} building-trade limited companies are registered in ${area} and still active. ${share(r.totals.established, r.totals.active)}% of them have been trading for ten years or more.`,
    `In the last 12 months ${n(r.totals.newYear)} were set up and ${n(r.totals.dissolvedYear)} were dissolved: a net ${net >= 0 ? 'gain' : 'loss'} of ${n(Math.abs(net))}. ${n(r.totals.insolvent)} are in liquidation, administration or another insolvency process right now.`,
    biggest ? `The biggest trade is ${biggest.label.toLowerCase()}, with ${n(biggest.active)} active companies.` : '',
  ].filter(Boolean)

  const figures = [
    ['Active now', r.totals.active],
    ['Trading 10+ years', r.totals.established],
    ['New, last 12 months', r.totals.newYear],
    ['Dissolved, last 12 months', r.totals.dissolvedYear],
  ] as const

  const head = (first: string) =>
    `<thead><tr class="border-b border-[#DDE2D5] text-sm text-[#465245]"><th scope="col" class="${th}">${first}</th><th scope="col" class="${th} text-right">Active</th><th scope="col" class="${th} text-right">Trading 10+ years</th><th scope="col" class="${th} text-right">New</th><th scope="col" class="${th} text-right">Dissolved</th><th scope="col" class="${th} text-right">Insolvency now</th></tr></thead>`
  const row = (label: string, f: { active: number; established: number; newYear: number; dissolvedYear: number; insolvent: number }) =>
    `<td class="${td} text-right">${n(f.active)}</td><td class="${td} text-right">${n(f.established)} <span class="text-[#465245]">(${share(f.established, f.active)}%)</span></td><td class="${td} text-right">${n(f.newYear)}</td><td class="${td} text-right">${n(f.dissolvedYear)}</td><td class="${td} text-right">${n(f.insolvent)}</td>`
  const groupRows = [...r.groups].sort((a, b) => b.active - a.active).map(g => `<tr class="border-b border-[#DDE2D5]"><th scope="row" class="${th}">${escapeHtml(g.label)}</th>${row(g.label, g)}</tr>`).join('')
  const townRows = r.towns.map(t => `<tr class="border-b border-[#DDE2D5]"><th scope="row" class="${th}"><a href="/${t.slug}" class="${link}">${escapeHtml(t.name)}</a></th>${row(t.name, t)}</tr>`).join('')
  const year = (iso: string) => iso.slice(0, 4)

  const week = r.week.registered.length
    ? `<ul class="flex flex-col divide-y divide-[#DDE2D5] rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF]">${r.week.registered
        .slice(0, 20)
        .map(c => `<li class="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-[15px]"><a href="/check/${escapeHtml(c.number)}" class="${link}">${escapeHtml(c.name)}</a><span class="text-sm text-[#465245]">${escapeHtml(c.trade)} · ${escapeHtml(c.town)} · registered ${escapeHtml(day(c.registered))}</span></li>`)
        .join('')}</ul>${r.week.registered.length > 20 ? `<p class="text-sm text-[#465245]">And ${n(r.week.registered.length - 20)} more.</p>` : ''}`
    : '<p class="text-[15px] text-[#465245]">No new building-trade companies were registered here in the last 7 days.</p>'

  const longest = r.longest.length
    ? `<ol class="flex flex-col divide-y divide-[#DDE2D5] rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF]">${r.longest
        .map(c => `<li class="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-[15px]"><a href="/check/${escapeHtml(c.number)}" class="${link}">${escapeHtml(c.name)}</a><span class="text-sm text-[#465245]">${escapeHtml(c.trade)} · ${escapeHtml(c.town)} · trading since ${escapeHtml(year(c.since))}</span></li>`)
        .join('')}</ol>`
    : '<p class="text-[15px] text-[#465245]">Couldn’t confirm the filings for this list today. It’s rebuilt daily.</p>'

  const body = `
        ${header('Hobwell research · Companies House data · updated daily', `Building trades in ${area}: the register in numbers`, `Every building-trade limited company registered in High Wycombe and the south Bucks towns around it: how many there are, how long they’ve traded, and who opened and closed this week. From the public Companies House register.`)}

        <section aria-label="Key figures" class="flex flex-col gap-6">
          <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#DDE2D5] bg-[#DDE2D5] lg:grid-cols-4">
            ${figures.map(([label, value]) => `<div class="flex flex-col gap-1 bg-[#FFFFFF] p-5"><dt class="text-sm text-[#465245]">${escapeHtml(label)}</dt><dd class="text-3xl font-normal tabular-nums tracking-tight text-[#263E34]">${n(value)}</dd></div>`).join('')}
          </dl>
          <div class="flex max-w-3xl flex-col gap-3 text-pretty text-[15px] leading-relaxed text-[#263E34]">${summary.map(s => `<p>${escapeHtml(s)}</p>`).join('')}</div>
        </section>

        <section aria-labelledby="week-title" class="flex flex-col gap-4">
          <h2 id="week-title" class="text-xl font-normal tracking-tight">This week on the register</h2>
          <p class="max-w-3xl text-[15px] leading-relaxed text-[#465245]">From ${escapeHtml(day(r.weekFrom))}: ${n(r.week.registered.length)} new building-trade compan${r.week.registered.length === 1 ? 'y' : 'ies'} registered, and ${n(r.week.dissolved)} dissolved. A new company has no track record yet, which isn’t a bad sign on its own, but check who’s behind it.</p>
          ${week}
        </section>

        <section aria-labelledby="trades-title" class="flex flex-col gap-4">
          <h2 id="trades-title" class="text-xl font-normal tracking-tight">By trade</h2>
          <div class="overflow-x-auto"><table class="w-full min-w-[40rem] text-[15px]"><caption class="sr-only">Building-trade companies by trade, ${escapeHtml(area)}</caption>${head('Trade')}<tbody>${groupRows}</tbody></table></div>
          <p class="text-sm text-[#465245]">“New” and “Dissolved” cover ${escapeHtml(day(r.yearFrom))} to ${escapeHtml(day(r.generatedAt))}. The other columns are as of today.</p>
        </section>

        <section aria-labelledby="towns-title" class="flex flex-col gap-4">
          <h2 id="towns-title" class="text-xl font-normal tracking-tight">By town</h2>
          <div class="overflow-x-auto"><table class="w-full min-w-[40rem] text-[15px]"><caption class="sr-only">Building-trade companies by town</caption>${head('Town')}<tbody>${townRows}</tbody></table></div>
        </section>

        <section aria-labelledby="longest-title" class="flex flex-col gap-4">
          <h2 id="longest-title" class="text-xl font-normal tracking-tight">The longest-trading, with filings up to date</h2>
          <p class="max-w-3xl text-[15px] leading-relaxed text-[#465245]">The ${n(r.longest.length)} oldest building-trade companies here that are still active, with no overdue accounts or confirmation statement and no insolvency history, each checked against its Companies House record today. <span class="text-[#263E34]">This isn’t a recommendation:</span> a long record says nothing about the quality of anyone’s work, and Hobwell hasn’t checked their ID or insurance unless they have a Hobwell record.</p>
          ${longest}
        </section>

        <section aria-labelledby="method-title" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#465245] sm:p-6">
          <h2 id="method-title" class="text-base font-normal tracking-tight text-[#263E34]">How we counted</h2>
          <p><span class="text-[#263E34]">Source:</span> the Companies House register, read through its official advanced search on ${escapeHtml(day(r.generatedAt))}. Only limited companies are on it: sole traders and partnerships aren’t counted.</p>
          <p><span class="text-[#263E34]">Which companies:</span> building-trade SIC codes (41201–41202 and 43110–43999), with a registered office in one of each town’s postcode districts. A registered office is often an accountant’s or a director’s home, so it may not be where the company works.</p>
          <p><span class="text-[#263E34]">Dissolved isn’t the same as failed.</span> Many owners close a company voluntarily. Insolvency is the clearer sign that a company couldn’t pay its debts.</p>
          <p>Thinking of hiring one? <a href="/check" class="${link}">Check any company free</a>, or <a href="/tools/company-watch" class="${link}">get an email if its status changes</a>. The same figures for ten towns: <a href="/research/trade-closures" class="${link}">building trade closures</a>.</p>
        </section>

        ${useThisData('high-wycombe-trades', null)}`

  return researchPage(
    {
      slug: 'high-wycombe-trades',
      crumb: 'High Wycombe trades',
      title: `Building trades in High Wycombe and south Bucks: the register in numbers — Hobwell research`,
      description: `${n(r.totals.active)} active building-trade companies in ${area}, ${n(r.totals.dissolvedYear)} dissolved in the last 12 months, and this week’s new registrations. From Companies House, updated daily.`,
      origin,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: `Building-trade companies in ${area}`,
          description: 'Building-trade limited companies by trade and town, with new, dissolved and insolvent counts, from the Companies House register.',
          url: `${origin}/research/high-wycombe-trades`,
          temporalCoverage: `${r.yearFrom}/${r.generatedAt.slice(0, 10)}`,
          dateModified: r.generatedAt.slice(0, 10),
          isAccessibleForFree: true,
          license: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
          creator: { '@type': 'Organization', name: 'Hobwell', url: origin },
          isBasedOn: 'https://find-and-update.company-information.service.gov.uk/',
        },
      ],
    },
    body,
  )
}

// ---------- /research ----------

export async function researchIndexPage(origin: string, { pricesLive }: { pricesLive: boolean }) {
  const card = (href: string, title: string, text: string, tag: string) =>
    `<li><a href="${href}" class="group flex h-full flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]"><span class="text-xs uppercase tracking-widest text-[#465245]">${escapeHtml(tag)}</span><span class="text-lg font-normal tracking-tight group-hover:underline">${escapeHtml(title)}</span><span class="text-[15px] leading-relaxed text-[#465245]">${escapeHtml(text)}</span></a></li>`
  const body = `
        ${header('Hobwell research', 'Open data on UK home repairs and the businesses that do them', 'Reports built from public registers and Hobwell’s own data, updated daily. Free to quote and republish with a credit and a link.')}
        <ul class="grid gap-4 sm:grid-cols-2">
          ${card('/research/high-wycombe-trades', 'High Wycombe and south Bucks building trades', 'Every building-trade company on the register in High Wycombe, Marlow, Beaconsfield and Amersham: by trade, this week’s new and closed, and the longest-trading.', 'Companies House data')}
          ${card('/research/trade-closures', 'Building trade company closures, town by town', 'How many building-trade companies opened, closed and went into insolvency this year, from Companies House.', 'Companies House data')}
          ${card('/research/new-company-survival', 'How many new building companies last two years?', 'Of the building-trade companies set up since 2023, how many were dissolved within two years, town by town.', 'Companies House data')}
          ${pricesLive ? card('/research/home-repair-prices', 'What home repairs really cost', 'What checked professionals actually quoted homeowners on Hobwell, by trade.', 'Hobwell quote data') : ''}
        </ul>
        ${useThisData('research', null)}`
  return researchPage({ slug: '', crumb: 'Research', title: 'Research: open data on UK home repairs — Hobwell', description: 'Hobwell’s open data reports on UK building-trade companies and home repair prices, updated daily and free to republish.', origin }, body)
}
