import { confirmPage, messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { unsubscribeReminders } from '@/lib/date-reminders'

// One click from any reminder email. Deletes every reminder from that sign-up.
// The button on the page above, and mail apps' own one-click "Unsubscribe", both land here.
export async function POST(req: Request) {
  const back = { href: '/tools', label: 'Back to the free tools' }
  if (await limited(`reminders-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeReminders(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'These reminders have already been removed, so you won’t get any more.', back)
  return messagePage('Reminders stopped', 'You won’t get any more of these reminders. We’ve deleted them.', back)
}

// Opening the link only asks for confirmation: mail scanners and link previews open every link in an email, so a plain
// visit must never change anything (RFC 8058, OWASP). The button posts to this same address.
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Stop these reminders?', 'Press the button to stop them. Nothing changes until you do.', url.pathname + url.search, 'Stop the emails', { href: '/', label: 'Back to Hobwell' })
}
