import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { botResponse, isBot } from '@/lib/bot-protection'
import { newDomainSentence, registeredOn } from '@/lib/check/domain-facts'
import { lookupSite } from '@/lib/check/site-lookup'
import { clientIp, limited } from '@/lib/rate-limit'

// "Paste their website" on /check (lib/check/site-lookup.ts). Bot-protected, same-site only, rate limited per
// visitor and overall, since every lookup fetches someone else's site.
export const maxDuration = 45

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await isBot()) return botResponse()
  if ((await limited(`check-site:${clientIp(req)}`, 10)) || (await limited('check-site:all', 300, 3600))) return json({ error: 'rate-limited' }, 429)
  const body = (await req.json().catch(() => null)) as { url?: unknown } | null
  const result = await lookupSite(typeof body?.url === 'string' ? body.url : '')
  if (!result.ok) return json({ error: result.reason }, result.reason === 'bad-url' ? 400 : 422)
  const domain = result.host.replace(/^www\./, '')
  const registered = await registeredOn(domain).catch(() => null)
  return json({ ...result, registered, newDomain: newDomainSentence(domain, registered) })
}
