import { after } from 'next/server'
import { siteOrigin } from '@/lib/check/public-report'
import { foundingStatus } from '@/lib/founding'
import { letterCode, recordLetterScan } from '@/lib/letter-scans'
import { liveMode } from '@/lib/match-fees'
import { htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { joinBody, type JoinHook } from '@/lib/pages/join'
import { normaliseNumber } from '@/lib/check/companies-house'
import { niceName, publicReport } from '@/lib/check/public-report'
import { buildReport } from '@/lib/check/report'
import { unmatchedDemand } from '@/lib/recruitment'
import { qrSvg } from '@/lib/pages/record'
import { lookupCount } from '@/lib/check/demand'

// The pitch for tradespeople, to share as a link: hobwell.co.uk/join.
export async function GET(req: Request) {
  const code = letterCode(req)
  if (code) after(() => recordLetterScan(code))
  const origin = siteOrigin(req)
  const url = new URL(req.url)
  // A letter's hook (its code's first letter) and, when the QR carries it, the company it was sent to.
  const ref = (url.searchParams.get('ref') ?? '').trim().toUpperCase()
  const hookCode = /^[LABCD]\d{3}$/.test(ref) ? ref : null
  const number = normaliseNumber(url.searchParams.get('co') ?? '')
  const [qr, template, founding, company, demand] = await Promise.all([
    qrSvg(`${origin}/business?ref=join`),
    loadTemplate('town'),
    foundingStatus(null, liveMode()),
    number
      ? buildReport(number)
          .then(r => (r.ok ? publicReport(number, r.report) : null))
          .then(async r => (r ? { number, name: niceName(r.name), trading: r.trading, clean: r.trading && r.signals.every(sig => sig.severity === 'good'), label: r.label, lookups: r.trading ? await lookupCount(number) : 0 } : null))
          .catch(() => null)
      : Promise.resolve(null),
    hookCode?.startsWith('A') ? unmatchedDemand().catch(() => []) : Promise.resolve([]),
  ])
  const hook: JoinHook = { code: hookCode, company, demand }
  const html = renderPage(
    template,
    {
      title: 'Join Hobwell: win local work without paying for leads — Hobwell',
      description: 'For tradespeople in and around High Wycombe. Get your ID and insurance checked, quote on clear briefs, and pay one fixed match fee only when a customer picks you. No sign-up or monthly fees.',
      url: `${origin}/join`,
    },
    joinBody(qr, founding, hook),
  )
  return htmlResponse(html)
}
