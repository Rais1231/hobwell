import { curatedTowns } from '@/lib/check/coverage'
import { demandCompanies } from '@/lib/check/demand'
import { localCompanies } from '@/lib/check/local-companies'
import { niceName, siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { header, link } from '@/lib/pages/micro-tools'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { TRADE_GROUPS } from '@/lib/research/closures'
import { CURATED_TOWNS } from '@/lib/towns'

// /check/companies: every company page search engines are asked to index, as plain links grouped by town and
// trade, so each one is reachable from the site itself and not only from the sitemap. Same set as the sitemap
// (lib/check/local-companies.ts), from the same cached search.

const OTHER_GROUPS: { label: string; sic: string[] }[] = [
  { label: 'Cleaning and gardening', sic: ['81210', '81222', '81300'] },
  { label: 'Accountants and bookkeepers', sic: ['69201', '69202', '69203'] },
  { label: 'Web, software and IT', sic: ['62012', '62020', '62090', '63110', '63120'] },
  { label: 'Design', sic: ['74100'] },
]
const GROUPS = [...TRADE_GROUPS, ...OTHER_GROUPS]
const groupOf = (sic: string[]) => GROUPS.find(g => g.sic.some(code => sic.includes(code)))?.label ?? 'Other'
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const curated = await curatedTowns().catch(() => CURATED_TOWNS)
  const [towns, demand] = await Promise.all([Promise.all(curated.map(async town => ({ town, companies: await localCompanies(town).catch(() => []) }))), demandCompanies()])
  // Companies indexed because people looked them up (lib/check/demand.ts), unless a town list already has them.
  const inTowns = new Set(towns.flatMap(t => t.companies.map(c => c.number)))
  const elsewhere = demand.filter(d => !inTowns.has(d.companyNumber))
  const total = towns.reduce((n, t) => n + t.companies.length, 0) + elsewhere.length

  const sections = towns
    .filter(t => t.companies.length)
    .map(({ town, companies }) => {
      const byGroup = new Map<string, typeof companies>()
      for (const c of companies) {
        const g = groupOf(c.sic)
        byGroup.set(g, [...(byGroup.get(g) ?? []), c])
      }
      const groups = GROUPS.map(g => g.label).concat('Other').filter(label => byGroup.has(label))
      return `
        <section aria-labelledby="town-${town.slug}" class="flex flex-col gap-6 border-t border-[#EADFC6] pt-8">
          <h2 id="town-${town.slug}" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]"><a href="/${town.slug}" class="hover:underline">${escapeHtml(town.name)}</a> <span class="text-base text-[#3F5C53]">· ${companies.length.toLocaleString('en-GB')} companies</span></h2>
          ${groups
            .map(label => {
              const list = [...byGroup.get(label)!].sort((a, b) => niceName(a.name).localeCompare(niceName(b.name)))
              return `<div id="${town.slug}-${slug(label)}" class="flex flex-col gap-2">
            <h3 class="text-base font-normal tracking-tight text-[#1E4A3E]">${escapeHtml(label)} <span class="text-sm text-[#3F5C53]">(${list.length})</span></h3>
            <ul class="grid gap-x-8 gap-y-1.5 text-[15px] sm:grid-cols-2 lg:grid-cols-3">${list.map(c => `<li class="min-w-0"><a href="/check/${encodeURIComponent(c.number)}" class="${link} break-words">${escapeHtml(niceName(c.name))}</a> <span class="text-xs text-[#3F5C53]">${escapeHtml(c.district)}${c.incorporated ? ` · ${escapeHtml(c.incorporated.slice(0, 4))}` : ''}</span></li>`).join('')}</ul>
          </div>`
            })
            .join('')}
        </section>`
    })
    .join('')

  const elsewhereHtml = elsewhere.length
    ? `
        <section aria-labelledby="town-elsewhere" class="flex flex-col gap-4 border-t border-[#EADFC6] pt-8">
          <h2 id="town-elsewhere" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">Elsewhere in the UK <span class="text-base text-[#3F5C53]">· ${elsewhere.length.toLocaleString('en-GB')} companies</span></h2>
          <p class="max-w-3xl text-[15px] leading-relaxed text-[#3F5C53]">Companies outside the towns above that several people have checked on Hobwell recently.</p>
          <ul class="grid gap-x-8 gap-y-1.5 text-[15px] sm:grid-cols-2 lg:grid-cols-3">${elsewhere.map(c => `<li class="min-w-0"><a href="/check/${encodeURIComponent(c.companyNumber)}" class="${link} break-words">${escapeHtml(niceName(c.name))}</a> <span class="text-xs text-[#3F5C53]">${escapeHtml([c.district, groupOf(c.sic) === 'Other' ? null : groupOf(c.sic)].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>
        </section>`
    : ''

  const jump = towns
    .filter(t => t.companies.length)
    .map(({ town }) => `<a href="#town-${town.slug}" class="rounded-full border border-[#EADFC6] px-3 py-1.5 text-sm text-[#1E4A3E] hover:border-[#E9A23B]">${escapeHtml(town.name)}</a>`)
    .join('')

  const crumbs = [
    { name: 'Home', href: '/', path: '/' },
    { name: 'Check a business', href: '/check', path: '/check' },
    { name: 'Companies A–Z', path: '/check/companies' },
  ]
  const body = `
    ${breadcrumbs(crumbs)}
    <div class="flex flex-col gap-8 pb-12 pt-2">
      ${header('Check a business', 'Local companies A–Z', `${total.toLocaleString('en-GB')} active limited companies in the trades Hobwell covers, registered in the towns we serve and trading for at least two years. Open any one for its free check: status, filings, warning signs and any Hobwell record. Inclusion isn’t an endorsement.`)}
      ${jump ? `<nav aria-label="Towns" class="flex flex-wrap gap-2">${jump}</nav>` : ''}
      ${sections || elsewhereHtml ? `${sections}${elsewhereHtml}` : '<p class="text-[15px] text-[#3F5C53]">The list can’t be loaded just now. Please try again shortly, or <a href="/check" class="' + link + '">search for a company</a>.</p>'}
    </div>`

  const template = await loadTemplate('town')
  const html = renderPage(
    template,
    {
      title: 'Local companies A–Z: check before you hire — Hobwell',
      description: `${total.toLocaleString('en-GB')} active local limited companies by town and trade, each with a free check of its Companies House record before you hire or pay a deposit.`,
      url: `${origin}/check/companies`,
      noindex: !sections,
      jsonLd: [breadcrumbLd(origin, crumbs.map(c => ({ name: c.name, path: c.path })))],
    },
    body,
  )
  const res = htmlResponse(html)
  res.headers.set('Cache-Control', sections ? 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400' : 'no-store')
  return res
}
