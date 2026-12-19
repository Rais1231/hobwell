import { confirmCompanyAlert } from '@/lib/company-alerts'
import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

// The link in the confirmation email. Works without signing in; the token only ever went to that inbox.
export async function GET(req: Request) {
  const back = { href: '/tools/company-watch', label: 'Back to company alerts' }
  if (await limited(`company-alert-confirm:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const alert = await confirmCompanyAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!alert) return messagePage('Link expired', 'This confirmation link has expired or was already used. Ask for a new alert and use the newest email.', back, 410)
  return messagePage(`You’re watching ${alert.name}`, 'We’ll email you if Companies House shows a change: insolvency, a strike-off proposal, dissolution or overdue accounts. Every email has a one-click link to stop.', { href: `/check/${encodeURIComponent(alert.number)}`, label: `See the company check for ${alert.name}` })
}
