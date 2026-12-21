import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { cisVatBody, toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'cis-vat-calculator',
      title: 'CIS & reverse-charge VAT calculator for UK subcontractors — Hobwell',
      description: 'Work out your invoice, the CIS deduction (20%, 30% or gross) and the domestic reverse charge for VAT, and see what you’ll actually be paid. Free, no sign-up.',
      origin: siteOrigin(req),
      wide: true,
    },
    cisVatBody(),
  )
  return htmlResponse(html)
}
