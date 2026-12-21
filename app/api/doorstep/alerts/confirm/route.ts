import { confirmAlert } from '@/lib/doorstep'
import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

// The link in the confirmation email. Works without signing in; the token only ever went to that inbox.
export async function GET(req: Request) {
  const back = { href: '/doorstep', label: 'Back to doorstep warnings' }
  if (await limited(`doorstep-alert-confirm:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const alert = await confirmAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!alert) return messagePage('Link expired', 'This confirmation link has expired or was already used. Ask again on the doorstep page and use the newest email.', back, 410)
  return messagePage(`Warnings for ${alert.district} are on`, 'We’ll email you at most once a week, and only when people nearby report pushy or suspicious doorstep callers. Every email has a one-click link to stop.', back)
}
