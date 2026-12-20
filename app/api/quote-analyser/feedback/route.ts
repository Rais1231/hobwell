import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { sendEmail } from '@/lib/email'
import { staffQuoteFeedbackEmail } from '@/lib/email-templates'
import { clientIp, limited } from '@/lib/rate-limit'
import { siteOrigin } from '@/lib/check/public-report'

// "Did we miss something?" on /tools/quote-analyser. Receives only the IDs of the checks that appeared and an
// optional short note, never the quote, and emails them to the Hobwell team so the rules can be improved.
export async function POST(req: Request) {
  if (!(await isTrustedAppOrigin(req))) return new Response(null, { status: 403 })
  if ((await limited(`quote-feedback:${clientIp(req)}`, 5, 3600)) || (await limited('quote-feedback:all', 60, 3600))) return new Response(null, { status: 429 })
  const body = (await req.json().catch(() => null)) as { fired?: unknown; note?: unknown } | null
  const fired = Array.isArray(body?.fired) ? body!.fired.filter((id): id is string => typeof id === 'string' && /^[a-z-]{2,40}$/.test(id)).slice(0, 40) : []
  const note = typeof body?.note === 'string' ? body.note.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500) : ''
  if (!note && !fired.length) return new Response(null, { status: 400 })
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  const origin = siteOrigin(req)
  const email = staffQuoteFeedbackEmail({ fired, note }, path => `${origin}${path}`)
  await Promise.all(staff.map(to => sendEmail({ to, ...email }))).catch(() => {})
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
