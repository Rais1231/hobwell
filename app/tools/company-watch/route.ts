import { normaliseNumber } from '@/lib/check/companies-house'
import { htmlResponse } from '@/lib/page-template'
import { companyWatchPage } from '@/lib/pages/tools/company-watch'

// New design since 31 Dec 2026 (lib/pages/tools/company-watch.ts). Rollback: companyWatchBody + toolPage in
// lib/pages/micro-tools.ts, still in place.
export async function GET(req: Request) {
  // Company check pages can link here with ?number= to prefill it.
  const prefill = normaliseNumber((new URL(req.url).searchParams.get('number') ?? '').slice(0, 20)) ?? ''
  return htmlResponse(companyWatchPage(prefill))
}
