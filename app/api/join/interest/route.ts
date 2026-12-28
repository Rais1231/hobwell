import { clientIp, limited } from '@/lib/rate-limit'
import { countDaily } from '@/lib/daily-count'
import { sendEmail } from '@/lib/email'
import { requestEnquiries } from '@/lib/trade-outreach'

// "Send me enquiries" on /join (lib/pages/join.ts): one mobile or email and a company number. Public, so it's rate
// limited per visitor, and it only ever adds the company to the staff outreach list and tells the team.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (await limited(`join-interest:${clientIp(req)}`, 6, 3600)) return json({ error: 'busy' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const result = await requestEnquiries({ number: body.number, contact: body.contact, code: body.code })
  if (!result.ok) return json({ error: result.error }, result.error === 'unavailable' ? 503 : 400)
  await countDaily(`enquiries:${result.code ? result.code[0] : 'site'}`)
  const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  const text = `${result.name} (company ${result.number}) asked for enquiries on hobwell.co.uk/join${result.code ? `, from letter ${result.code}` : ''}. They left a ${result.by}.\n\nIt's at the top of "Trades you're approaching" in admin with a call-back for today. Get in touch today and help them finish their ID and insurance checks.\n\nhttps://hobwell.co.uk/admin`
  await Promise.all(staff.map(to => sendEmail({ to, subject: `Enquiries wanted: ${result.name}`, text }))).catch(() => {})
  return json({ ok: true, number: result.number, name: result.name })
}
