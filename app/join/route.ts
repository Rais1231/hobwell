import { after } from 'next/server'
import { siteOrigin } from '@/lib/check/public-report'
import { foundingStatus } from '@/lib/founding'
import { letterCode, recordLetterScan } from '@/lib/letter-scans'
import { liveMode } from '@/lib/match-fees'
import { htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { joinBody } from '@/lib/pages/join'
import { qrSvg } from '@/lib/pages/record'

// The pitch for tradespeople, to share as a link: hobwell.co.uk/join.
export async function GET(req: Request) {
  const code = letterCode(req)
  if (code) after(() => recordLetterScan(code))
  const origin = siteOrigin(req)
  const [qr, template, founding] = await Promise.all([qrSvg(`${origin}/business?ref=join`), loadTemplate('town'), foundingStatus(null, liveMode())])
  const html = renderPage(
    template,
    {
      title: 'Join Hobwell: win local work without paying for leads — Hobwell',
      description: 'For tradespeople in and around High Wycombe. Get your ID and insurance checked, quote on clear briefs, and pay one fixed match fee only when a customer picks you. No sign-up or monthly fees.',
      url: `${origin}/join`,
    },
    joinBody(qr, founding),
  )
  return htmlResponse(html)
}
