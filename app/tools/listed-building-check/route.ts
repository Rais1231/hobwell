import { htmlResponse } from '@/lib/page-template'
import { listedCheckPage } from '@/lib/pages/tools/listed-check'

// New design since 31 Dec 2026 (lib/pages/tools/listed-check.ts). Rollback: listedCheckBody + toolPage.
export function GET() {
  return htmlResponse(listedCheckPage())
}
