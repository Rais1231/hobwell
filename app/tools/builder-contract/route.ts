import { htmlResponse } from '@/lib/page-template'
import { agreementPage } from '@/lib/pages/tools/agreement'

// New design since 31 Dec 2026 (lib/pages/tools/agreement.ts). Rollback: builderContractBody + toolPage.
export function GET() {
  return htmlResponse(agreementPage())
}
