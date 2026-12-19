import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { jobsWaitingPage } from '@/lib/pages/jobs-waiting'
import { unmatchedDemand, type Demand } from '@/lib/recruitment'

export async function GET(req: Request) {
  // The page still renders (without counts) if the database can't be read.
  const demand = await unmatchedDemand().catch(error => {
    console.error('[jobs-waiting] demand unavailable', error instanceof Error ? error.message : '')
    return [] as Demand[]
  })
  return htmlResponse(await jobsWaitingPage(demand, siteOrigin(req)), 200, 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600')
}
