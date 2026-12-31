import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import { localCompanies, type LocalCompany } from '@/lib/check/local-companies'
import { sicForTrade } from '@/lib/check/local-links'
import { niceName } from '@/lib/check/public-report'
import { REGION_PRICE_NOTE, locationBySlug } from '@/lib/locations'
import { TOWN_TRADES, pricesFor, townBySlug, type Town, type TownTrade } from '@/lib/towns'
import { shellPage } from '@/lib/pages/shell'

// Town pages and trade-in-town pages on the new design (drafts at /draft/town/<town> and /draft/trade/<trade>/<town>).
// Built from chapter 28 (Y-033 to Y-044: real local content, not swapped town names; what to check for the trade,
// typical prices with sources, local proof), chapter 18 (G-054, G-060: no doorway pages), chapter 23 (fair ordering
// of named companies, Q-078) and chapter 29 (registrations by trade, O-051 to O-060). Every list comes from the live
// register (lib/check/local-companies.ts) or Hobwell's own data files; nothing is invented per town.

const e = escapeHtml

const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`
const GAS_SAFE = ext('https://www.gassaferegister.co.uk/', 'Gas Safe Register')
const WASTE = ext('https://environment.data.gov.uk/public-register/view/search-waste-carriers-brokers', 'Environment Agency waste carrier register')

// What to check for each trade, built from what people search ("how to check a plumber is registered", "how to check
// an electrician is qualified uk", "how to check a gas safe engineer", "do gardeners need a waste carriers licence";
// Google UK, 31 Dec 2026) and answered from the official registers, each linked. Nothing from lib/towns.ts copy.
const TRADE_CHECKS: Record<string, { heading: string; points: string[]; ask: string[] }> = {
  plumbers: {
    heading: 'How to check a plumber is registered',
    points: [
      `There’s no legal register for plumbers. Look them up on ${ext('https://www.watersafe.org.uk/', 'WaterSafe')}, the register of approved plumbers.`,
      `Any gas work, such as a boiler or gas hob, must be done by a Gas Safe registered engineer. Check their licence number on the ${GAS_SAFE}.`,
    ],
    ask: ['Are you on WaterSafe or another approved plumber scheme?', 'Who will do any gas work, and what’s their Gas Safe licence number?'],
  },
  'heating-engineers': {
    heading: 'How to check a heating engineer',
    points: [
      `Gas boilers must be fitted by a Gas Safe registered engineer. Their ID card has a licence number: check it on the ${GAS_SAFE}, and check it covers boilers.`,
      `Oil boilers: look for ${ext('https://www.oftec.org/', 'OFTEC')} registration. Heat pumps: you need an ${ext('https://mcscertified.com/', 'MCS certified')} installer to get the Boiler Upgrade Scheme grant.`,
    ],
    ask: ['What’s your Gas Safe licence number?', 'Will you register the new boiler and give me the certificate?'],
  },
  electricians: {
    heading: 'How to check an electrician is qualified',
    points: [
      `Look them up on the ${ext('https://www.electricalcompetentperson.co.uk/', 'electrical competent person register')}, which covers NICEIC, NAPIT and the other schemes.`,
      'New circuits, a new fuse box and most bathroom work need Building Regulations sign-off. A registered electrician can certify it themselves, and you should get a certificate.',
    ],
    ask: ['Which scheme are you registered with?', 'Will I get a certificate and Building Regulations sign-off?'],
  },
  handymen: {
    heading: 'How to check a handyman',
    points: [
      'There’s no register for handymen, so ask for proof of insurance, and check their company if they have one.',
      'Gas work needs a Gas Safe engineer, and new electrical circuits need a registered electrician, whoever you hire.',
      `Taking rubbish away? They must be a registered waste carrier. Check on the ${WASTE}: you can be fined if your waste is dumped.`,
    ],
    ask: ['Are you insured for this work?', 'If you take waste away, what’s your waste carrier number?'],
  },
  gardeners: {
    heading: 'Does a gardener need a waste carrier licence?',
    points: [
      `Yes, if they take your garden waste away. Check them on the ${WASTE}: you can be fined if your waste is fly-tipped.`,
      `For tree work, look for an ${ext('https://www.trees.org.uk/', 'Arboricultural Association approved contractor')}, and check with your council that the tree isn’t protected.`,
    ],
    ask: ['What’s your waste carrier registration number?', 'Will you check the tree isn’t protected before you start?'],
  },
}
const LIST = 12

/** Registered companies listed alphabetically, so nobody is ranked by anything they could pay for (Q-078, O-031). */
function companyList(list: LocalCompany[], heading: string, id: string) {
  if (!list.length) return ''
  const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name)).slice(0, LIST)
  const items = sorted
    .map(c => `<li><a class="link" href="/check/${encodeURIComponent(c.number)}">${e(niceName(c.name))}</a><span class="row-note">${e(c.district)}${c.incorporated ? ` · since ${e(c.incorporated.slice(0, 4))}` : ''}</span></li>`)
    .join('')
  return `<section class="section section--short" aria-labelledby="${id}">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="${id}" class="h2">${heading}</h2>
          <p>${list.length} active ${list.length === 1 ? 'company is' : 'companies are'} registered here on the Companies House register. A to Z, first ${Math.min(LIST, list.length)}: open any to see its check.</p>
          <ul class="company-list">${items}</ul>
          <p class="small">Being on the register isn’t a recommendation, and Hobwell isn’t paid to list anyone.</p>
        </div>
      </div>
    </section>`
}

function searchHero(title: string, lead: string, label: string) {
  return `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <p class="label">${label}</p>
            <h1 id="page-title" class="h1 h1--result">${title}</h1>
            <p class="lead">${lead}</p>
          </div>
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder" novalidate>
            <div class="field">
              <label for="q">Builder’s name, company number or phone number</label>
              <div class="search">
                <input id="q" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" data-suggest-go data-suggest-status="q-status">
                <button class="btn btn-main" type="submit">Check this builder</button>
                <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
              </div>
              <p id="q-status" class="sr-only" role="status"></p>
            </div>
          </form>
          <p class="small">Free. <span class="nowrap">No sign-up.</span> The builder never knows it was you.</p>
        </div>
      </div>
    </section>`
}

function pricesTable(trade: TownTrade, regionNote: string | null) {
  const rows = pricesFor(trade.group)
  if (!rows.length) return ''
  const body = rows.map(p => `<tr><th scope="row">${e(p.job)}</th><td class="num-cell">£${p.low.toLocaleString('en-GB')} to £${p.high.toLocaleString('en-GB')}</td></tr>`).join('')
  return `<section class="section section--short tint" aria-labelledby="prices-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="prices-title" class="h2">Typical prices for ${e(trade.plural.toLowerCase())}</h2>
          <div class="table-wrap"><table class="data-table">
            <caption class="sr-only">Typical UK price ranges for common ${e(trade.singular)} jobs</caption>
            <thead><tr><th scope="col">Job</th><th scope="col" class="num-cell">Typical UK price</th></tr></thead>
            <tbody>${body}</tbody>
          </table></div>
          <p class="small">From Hobwell’s UK price guide. ${regionNote ? e(regionNote) + ' ' : ''}<a class="link" href="/quote-check">Compare your quote</a></p>
        </div>
      </div>
    </section>`
}

function nearbyLinks(town: Town, tradeSlug: string | null) {
  const links = town.nearby
    .map(slug => townBySlug(slug))
    .filter((t): t is Town => Boolean(t))
    .map(t => `<li><a class="link" href="${tradeSlug ? `/draft/trade/${tradeSlug}/${t.slug}` : `/draft/town/${t.slug}`}">${e(t.name)}</a></li>`)
    .join('')
  return links ? `<ul class="link-list inline-links">${links}</ul>` : ''
}

const journeyScript = `<script src="/hobwell/suggest.js" defer></script>`

export async function townPage(town: Town) {
  const companies = await localCompanies(town).catch(() => [] as LocalCompany[])
  const districts = town.districts.map(d => d.code).join(', ')
  const trades = TOWN_TRADES.map(t => `<li><a class="link" href="/draft/trade/${t.slug}/${town.slug}">Check ${/^[aeiou]/i.test(t.singular) ? 'an' : 'a'} ${e(t.singular)} in ${e(town.name)}</a></li>`).join('')
  const body = `
    ${searchHero(`Check a builder in ${e(town.name)}`, `See what the official record says about any ${e(town.name)} company before you pay a deposit.`, `${e(town.name)}, ${e(town.county)}`)}
    ${companyList(companies, `Building and trade companies in ${e(town.name)}`, 'local-title')}
    <section class="section section--short tint" aria-labelledby="find-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="find-title" class="h2">Finding a good builder in ${e(town.name)}</h2>
          <ol class="steps-list">
            <li>Ask neighbours who’ve had similar work done who they used, and look at the work.</li>
            <li>Get at least 3 written quotes for the same job.</li>
            <li>Check each company’s official record above before you choose.</li>
            <li>Ask to see insurance, and any registration the work needs.</li>
            <li>Pay in stages as work is done, not a large deposit up front.</li>
          </ol>
          <p class="small">From the advice of ${ext('https://www.trustmark.org.uk/', 'TrustMark')} and ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice')}. Covers postcode districts ${e(districts)}.</p>
        </div>
      </div>
    </section>
    <section class="section section--short" aria-labelledby="trades-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="trades-title" class="h3">Checking a particular trade?</h2>
          <ul class="link-list">${trades}</ul>
        </div>
      </div>
    </section>
    <section class="section section--short" aria-labelledby="near-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="near-title" class="h3">Nearby towns</h2>
          ${nearbyLinks(town, null)}
        </div>
      </div>
    </section>`
  return shellPage({
    title: `Check a builder in ${town.name} | Hobwell`,
    description: `Check any ${town.name} builder’s company record before you pay: trading, accounts on time, insolvency. ${companies.length ? `${companies.length} local building and trade companies on the register. ` : ''}Free.`,
    path: `/${town.slug}`,
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: town.name }],
    body,
    scripts: journeyScript,
  })
}

export async function tradeTownPage(trade: TownTrade, town: Town) {
  const all = await localCompanies(town).catch(() => [] as LocalCompany[])
  const codes = new Set(sicForTrade(trade.slug))
  const companies = all.filter(c => c.sic.some(code => codes.has(code)))
  const region = locationBySlug(town.slug)?.region
  const regionNote = region ? REGION_PRICE_NOTE[region] : null
  const info = TRADE_CHECKS[trade.slug] ?? { heading: `How to check a ${trade.singular}`, points: ['Ask for proof of insurance, and check their company record.'], ask: ['Are you insured for this work?'] }
  const body = `
    ${searchHero(`Check a ${e(trade.singular)} in ${e(town.name)}`, `See what the official record says about any ${e(town.name)} ${e(trade.singular)} with a company, before you pay.`, `${e(trade.plural)} in ${e(town.name)}`)}
    <section class="section" aria-labelledby="check-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="check-title" class="h2">${e(info.heading)}</h2>
          <ul class="ticks ticks--done">${info.points.map(p => `<li>${p}</li>`).join('')}</ul>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="ask-title">
          <h3 id="ask-title" class="h3">Ask before you hire</h3>
          <ul class="ticks">${info.ask.map(q => `<li>${e(q)}</li>`).join('')}</ul>
        </aside>
      </div>
    </section>
    ${pricesTable(trade, regionNote)}
    ${companyList(companies, `${e(trade.plural)} registered in ${e(town.name)}`, 'local-title')}
    <section class="section section--short tint" aria-labelledby="near-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="near-title" class="h3">${e(trade.plural)} in nearby towns</h2>
          ${nearbyLinks(town, trade.slug)}
          <a class="link link-block" href="/draft/town/${town.slug}">All trades in ${e(town.name)}</a>
        </div>
      </div>
    </section>`
  return shellPage({
    title: `${trade.plural} in ${town.name}: check before you pay | Hobwell`,
    description: `Check a ${trade.singular} in ${town.name} before you pay: the company record, registrations and typical prices.${companies.length ? ` ${companies.length} registered locally.` : ''} Free.`,
    path: `/${trade.slug}/${town.slug}`,
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: town.name, href: `/draft/town/${town.slug}` }, { label: trade.plural }],
    body,
    scripts: journeyScript,
  })
}
