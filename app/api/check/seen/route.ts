import { after } from 'next/server'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { botResponse, isBot } from '@/lib/bot-protection'
import { normaliseNumber } from '@/lib/check/companies-house'
import { recordLookup } from '@/lib/check/demand'
import { clientIp, limited } from '@/lib/rate-limit'

// The check page tells us a real visitor viewed a company (lib/check/demand.ts). Bot-protected, same-site only,
// rate limited, and the answer never says whether anything changed.
export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return new Response(null, { status: 403 })
  if (await isBot()) return botResponse()
  if (await limited(`check-seen:${clientIp(req)}`, 30)) return new Response(null, { status: 204 })
  const body = (await req.json().catch(() => null)) as { n?: unknown } | null
  const number = normaliseNumber(typeof body?.n === 'string' ? body.n : '')
  if (number) after(() => recordLookup(number, req))
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
