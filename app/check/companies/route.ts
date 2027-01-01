import { curatedTowns } from '@/lib/check/coverage'
import { demandCompanies } from '@/lib/check/demand'
import { localCompanies } from '@/lib/check/local-companies'
import { niceName } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { companiesAzPage, type AzTown } from '@/lib/pages/companies-az'
import { TRADE_GROUPS } from '@/lib/research/closures'
import { CURATED_TOWNS } from '@/lib/towns'

// /check/companies: every company page search engines are asked to index, as plain links grouped by town and
// trade, so each one is reachable from the site itself and not only from the sitemap. Same set as the sitemap
// (lib/check/local-companies.ts), from the same cached search. The page itself is lib/pages/companies-az.ts
// (the old inline page is in git history before runs/2027-01-01-companies-jobs-pages.md).

const OTHER_GROUPS: { label: string; sic: string[] }[] = [
  { label: 'Cleaning and gardening', sic: ['81210', '81222', '81300'] },
  { label: 'Accountants and bookkeepers', sic: ['69201', '69202', '69203'] },
  { label: 'Web, software and IT', sic: ['62012', '62020', '62090', '63110', '63120'] },
  { label: 'Design', sic: ['74100'] },
]
const GROUPS = [...TRADE_GROUPS, ...OTHER_GROUPS]
const groupOf = (sic: string[]) => GROUPS.find(g => g.sic.some(code => sic.includes(code)))?.label ?? 'Other'
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export async function GET() {
  const curated = await curatedTowns().catch(() => CURATED_TOWNS)
  const [towns, demand] = await Promise.all([Promise.all(curated.map(async town => ({ town, companies: await localCompanies(town).catch(() => []) }))), demandCompanies()])
  // Companies indexed because people looked them up (lib/check/demand.ts), unless a town list already has them.
  const inTowns = new Set(towns.flatMap(t => t.companies.map(c => c.number)))
  const elsewhere = demand.filter(d => !inTowns.has(d.companyNumber))
  const total = towns.reduce((n, t) => n + t.companies.length, 0) + elsewhere.length

  // Grouped by town, then trade (same order and section ids as before: #town-<slug>, #<slug>-<trade>).
  const azTowns: AzTown[] = towns
    .filter(t => t.companies.length)
    .map(({ town, companies }) => {
      const byGroup = new Map<string, typeof companies>()
      for (const c of companies) {
        const g = groupOf(c.sic)
        byGroup.set(g, [...(byGroup.get(g) ?? []), c])
      }
      const groups = GROUPS.map(g => g.label).concat('Other').filter(label => byGroup.has(label))
      return {
        slug: town.slug,
        name: town.name,
        count: companies.length,
        groups: groups.map(label => ({
          id: slug(label),
          label,
          companies: [...byGroup.get(label)!]
            .sort((a, b) => niceName(a.name).localeCompare(niceName(b.name)))
            .map(c => ({ number: c.number, name: c.name, note: [c.district, c.incorporated ? `since ${c.incorporated.slice(0, 4)}` : null].filter(Boolean).join(' · ') })),
        })),
      }
    })
  const azElsewhere = elsewhere.map(c => ({ number: c.companyNumber, name: c.name, note: [c.district, groupOf(c.sic) === 'Other' ? null : groupOf(c.sic)].filter(Boolean).join(' · ') }))

  const res = htmlResponse(companiesAzPage({ towns: azTowns, elsewhere: azElsewhere, total }))
  res.headers.set('Cache-Control', azTowns.length ? 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400' : 'no-store')
  return res
}
