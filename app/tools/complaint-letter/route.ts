import { htmlResponse } from '@/lib/page-template'
import { complaintLetterPage } from '@/lib/pages/tools/complaint-letter'

// New design since 31 Dec 2026 (lib/pages/tools/complaint-letter.ts). Rollback: complaintLetterBody + toolPage.
export function GET() {
  return htmlResponse(complaintLetterPage())
}
