import { after } from 'next/server'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { botResponse, isBot } from '@/lib/bot-protection'
import { normaliseNumber } from '@/lib/check/companies-house'
import { lookupCount, recordLookup } from '@/lib/check/demand'
import { recordReferral, referringHost } from '@/lib/check/referrals'
import { clientIp, limited } from '@/lib/rate-limit'

// The check page tells us a real visitor viewed a company (lib/check/demand.ts). Bot-protected, same-site only and
// rate limited. The answer is only how many different people checked the company in the last 30 days before this
// visit (for "Checked by N people"), never whether this visit changed anything.
const noStore = { 'Cache-Control': 'no-store' }

export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return new Response(null, { status: 403 })
  if (await isBot()) return botResponse()
  if (await limited(`check-seen:${clientIp(req)}`, 30)) return new Response(null, { status: 204, headers: noStore })
  const body = (await req.json().catch(() => null)) as { n?: unknown; from?: unknown } | null
  const number = normaliseNumber(typeof body?.n === 'string' ? body.n : '')
  if (!number) return new Response(null, { status: 204, headers: noStore })
  const checked = await lookupCount(number)
  const from = referringHost(body?.from)
  after(async () => {
    await recordLookup(number, req)
    if (from) await recordReferral(number, from)
  })
  return Response.json({ checked }, { headers: noStore })
}
