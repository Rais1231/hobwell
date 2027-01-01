import 'server-only'
import { niceName } from '@/lib/check/public-report'
import { escapeHtml as e } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'

// /check/companies on the new design (runs/2027-01-01-companies-jobs-pages.md). Same data as before (built in
// app/check/companies/route.ts from lib/check/local-companies.ts and lib/check/demand.ts, the same set as the
// sitemap): every company page search engines are asked to index, as plain links by town and trade, so each is
// reachable from the site and not only from the sitemap. Facts checked: active and trading 2+ years
// (local-companies.ts passesRegisterTest), "elsewhere" = 3 different people checked it within 30 days (demand.ts).

export type AzCompany = { number: string; name: string; note: string }
export type AzGroup = { id: string; label: string; companies: AzCompany[] }
export type AzTown = { slug: string; name: string; count: number; groups: AzGroup[] }

const list = (companies: AzCompany[]) =>
  `<ul class="az-list">${companies.map(c => `<li><a class="link" href="/check/${encodeURIComponent(c.number)}">${e(niceName(c.name))}</a>${c.note ? `<span class="row-note">${e(c.note)}</span>` : ''}</li>`).join('')}</ul>`

export function companiesAzPage(o: { towns: AzTown[]; elsewhere: AzCompany[]; total: number }) {
  const has = o.towns.length > 0
  const n = (x: number) => x.toLocaleString('en-GB')
  const townSections = o.towns
    .map(
      t => `
    <section class="section section--short" aria-labelledby="town-${t.slug}">
      <div class="container stack gap-3">
        <h2 id="town-${t.slug}" class="h2">${e(t.name)}: ${n(t.count)} companies</h2>
        <p><a class="link link-tap" href="/${e(t.slug)}">Trades in ${e(t.name)}</a></p>
        ${t.groups
          .map(
            g => `<div id="${t.slug}-${g.id}" class="stack gap-2 tier-block">
          <h3 class="h3">${e(g.label)} (${g.companies.length})</h3>
          ${list(g.companies)}
        </div>`,
          )
          .join('')}
      </div>
    </section>`,
    )
    .join('')

  const elsewhere = o.elsewhere.length
    ? `
    <section class="section section--short" aria-labelledby="town-elsewhere">
      <div class="container stack gap-3">
        <h2 id="town-elsewhere" class="h2">Elsewhere in the UK: ${n(o.elsewhere.length)} companies</h2>
        <p>Companies outside the towns above that at least 3 different people checked on Hobwell in the last 30 days.</p>
        ${list(o.elsewhere)}
      </div>
    </section>`
    : ''

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h1 id="page-title" class="h1 h1--result">Local companies A to Z</h1>
          <p class="lead">${has || o.elsewhere.length ? `${n(o.total)} active limited companies in the trades we cover, registered in the towns we serve.` : 'Active limited companies in the trades we cover, registered in the towns we serve.'} Each has traded for at least 2 years.</p>
          <p>Open any one for its free check: status, filings, warning signs and any Hobwell record. Being listed isn’t a recommendation.</p>
          ${has ? `<nav aria-label="Towns" class="stack gap-1"><p class="label" aria-hidden="true">Jump to a town</p><ul class="link-list inline-links">${o.towns.map(t => `<li><a class="link link-tap" href="#town-${t.slug}">${e(t.name)}</a></li>`).join('')}${o.elsewhere.length ? '<li><a class="link link-tap" href="#town-elsewhere">Elsewhere in the UK</a></li>' : ''}</ul></nav>` : ''}
          ${has || o.elsewhere.length ? '' : '<p>The list can’t be loaded just now. Try again shortly, or <a class="link" href="/check">search for a company</a>.</p>'}
        </div>
      </div>
    </section>
    ${townSections}${elsewhere}`

  return shellPage({
    title: 'Local companies A to Z: check before you hire | Hobwell',
    description: `${n(o.total)} active local limited companies by town and trade, each with a free check of its Companies House record before you hire or pay a deposit.`,
    path: '/check/companies',
    noindex: !has,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder', href: '/check' }, { label: 'Companies A to Z' }],
    body,
  })
}
