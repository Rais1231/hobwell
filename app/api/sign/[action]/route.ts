import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { lockScope, reportProblem, requestSignoff, setPublished, signOff } from '@/lib/signoffs'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const ACTIONS = ['request', 'lock', 'confirm', 'problem', 'publish']

// The customer's side of a work record (/lock/<id>):
//   request: email me my link (bot-protected; it only goes to the address entered)
//   lock:    "Lock this scope", with the token from that email
//   confirm: "Sign off", with the token and the customer's answers
//   problem: report a problem during the warranty, with the token
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params
  if (!ACTIONS.includes(action)) return json({ error: 'not-found' }, 404)
  if (action === 'request' && (await isBot())) return botResponse()
  if (await limited(`sign-${action}:${clientIp(req)}`, action === 'request' || action === 'problem' ? 10 : 20)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> | null = null
  try {
    const parsed = (await req.json()) as unknown
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {}
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  if (action === 'request') {
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (email && (await limited(`sign-email:${email}`, 5, 3600))) return json({ error: 'rate-limited' }, 429)
  }
  const token = String(body?.token ?? '')
  const result =
    action === 'request'
      ? await requestSignoff(body, link)
      : action === 'lock'
        ? await lockScope(token, link)
        : action === 'confirm'
          ? await signOff(token, body, link)
          : action === 'publish'
            ? await setPublished(token, body?.publish)
            : await reportProblem(body, link)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'not-found' ? 404 : result.reason === 'expired' ? 410 : 400)
  return json({ ok: true })
}
