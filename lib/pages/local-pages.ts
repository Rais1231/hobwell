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
  const trades = TOWN_TRADES.map(t => `<li><a class="link" href="/draft/trade/${t.slug}/${town.slug}">${e(t.plural)} in ${e(town.name)}</a></li>`).join('')
  const body = `
    ${searchHero(`Check a builder in ${e(town.name)}`, `See what the official record says about any ${e(town.name)} company before you pay a deposit.`, `${e(town.name)}, ${e(town.county)}`)}
    ${companyList(companies, `Building and trade companies in ${e(town.name)}`, 'local-title')}
    <section class="section section--short tint" aria-labelledby="trades-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="trades-title" class="h2">Hiring a trade in ${e(town.name)}?</h2>
          <p>What to check, typical prices and local registered companies, by trade.</p>
          <ul class="link-list">${trades}</ul>
          <p class="small">Covers postcode districts ${e(districts)}.</p>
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
  const body = `
    ${searchHero(`Check a ${e(trade.singular)} in ${e(town.name)}`, `${e(trade.intro)} Check the company before you pay a deposit.`, `${e(trade.plural)} in ${e(town.name)}`)}
    <section class="section" aria-labelledby="check-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="check-title" class="h2">What to check before you hire</h2>
          <ul class="ticks ticks--done">
            <li>The company record: trading, accounts on time, no insolvency. <a class="link" href="#q" data-focus="q">Check it above</a>.</li>
            <li>Proof of public liability insurance.</li>
            ${trade.extraCheck ? `<li>${e(trade.extraCheck)}</li>` : ''}
            <li>A written quote with the price, what’s included and staged payments. <a class="link" href="/tools/quote-analyser">Check the quote</a>.</li>
          </ul>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="ask-title">
          <h2 id="ask-title" class="h3">Questions to ask</h2>
          <ul class="ticks">
            <li>Can you put the full price in writing before you start?</li>
            <li>Are you insured for this work, and can I see the certificate?</li>
            <li>Is there a deposit, how much, and what does it cover?</li>
          </ul>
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
    description: `Check a ${trade.singular} in ${town.name} before you pay: the company record, insurance${trade.extraCheck ? ', registrations' : ''} and typical prices.${companies.length ? ` ${companies.length} registered locally.` : ''} Free.`,
    path: `/${trade.slug}/${town.slug}`,
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: town.name, href: `/draft/town/${town.slug}` }, { label: trade.plural }],
    body,
    scripts: journeyScript,
  })
}
