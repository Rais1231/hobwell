import { htmlResponse } from '@/lib/page-template'
import { briefPage } from '@/lib/pages/brief-page'

// /brief on the new design (next.config.mjs points /brief here). Rollback: point /brief back at /hobwell/brief.html.
export function GET() {
  return htmlResponse(briefPage())
}
