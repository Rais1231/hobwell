import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { landlordBody } from '@/lib/pages/compliance-tools'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'landlord-compliance',
      title: 'Landlord safety dates calculator (England): gas safety, EICR and EPC — Hobwell',
      description: 'When your gas safety check, electrical safety report (EICR) and EPC are next due, the rules for each, and a calendar file with reminders. For landlords in England. Free, nothing stored.',
      origin: siteOrigin(req),
    },
    landlordBody(),
  )
  return htmlResponse(html)
}
