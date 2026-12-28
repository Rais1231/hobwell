import { curatedTowns } from '@/lib/check/coverage'
import { demandCompanies } from '@/lib/check/demand'
import { localCompanies } from '@/lib/check/local-companies'
import { openTrades } from '@/lib/open-standard'
import { CURATED_TOWNS } from '@/lib/towns'

// Company pages: exactly the set /check/[number] marks "index, follow" (see isIndexed there). That's the curated
// local companies in the sectors Hobwell serves, companies indexed on demand, and companies a checked, listed
// business on Hobwell has claimed. Every other company page is noindex and never listed, so Search Console sees no
// conflicts.
export async function sitemapCompanyNumbers() {
  const [curated, records] = await Promise.all([
    curatedTowns()
      .catch(() => CURATED_TOWNS)
      .then(towns => Promise.all([...towns.map(town => localCompanies(town).catch(() => [])), demandCompanies().then(rows => rows.map(r => ({ number: r.companyNumber })))]))
      .then(lists => lists.flat().map(c => c.number)),
    openTrades().catch(() => []),
  ])
  return [...new Set([...curated, ...records.flatMap(trade => (trade.companyNumber ? [trade.companyNumber] : []))])]
}
