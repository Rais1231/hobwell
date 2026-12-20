import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { botResponse, isBot } from '@/lib/bot-protection'
import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { planReminders, requestReminders } from '@/lib/date-reminders'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Reminder sign-up from the landlord and MTD tools. Sends a confirmation email; nothing else until it's confirmed. */
export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return json({ error: 'forbidden' }, 403)
  if (await isBot()) return botResponse()
  if (await limited(`reminders:${clientIp(req)}`, 10)) return json({ error: 'rate-limited' }, 429)
  const parsed = (await req.json().catch(() => null)) as unknown
  const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  const plan = planReminders(body)
  if (!plan) return json({ error: 'bad-request' }, 400)
  // Per address too, so nobody can fill someone's inbox with confirmation emails.
  if (await limited(`reminders-email:${plan.email}`, 5, 3600)) return json({ error: 'rate-limited' }, 429)
  const origin = siteOrigin(req)
  const result = await requestReminders(plan, path => `${origin}${path}`)
  if (!result.ok) return json({ error: result.reason }, result.reason === 'nothing-upcoming' ? 422 : 409)
  return json({ ok: true, count: result.count })
}
