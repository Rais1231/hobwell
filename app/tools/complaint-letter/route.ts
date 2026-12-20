import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { complaintLetterBody } from '@/lib/pages/complaint-letter'
import { toolPage } from '@/lib/pages/micro-tools'

export async function GET(req: Request) {
  const html = await toolPage(
    {
      slug: 'complaint-letter',
      title: 'Complaint letter to a builder: free template under the Consumer Rights Act — Hobwell',
      description: 'Write a firm complaint letter to a builder or tradesperson for poor work, unfinished work, an unfair bill or a deposit refund, using your Consumer Rights Act 2015 rights. Plus an unpaid invoice letter for businesses. Free.',
      origin: siteOrigin(req),
    },
    complaintLetterBody(),
  )
  return htmlResponse(html)
}
