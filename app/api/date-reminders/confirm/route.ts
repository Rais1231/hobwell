import { confirmPage, messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { confirmReminders } from '@/lib/date-reminders'

// The link in the confirmation email. Works without signing in; the token only ever went to that inbox.
// The confirmation button on the page below posts here.
export async function POST(req: Request) {
  const back = { href: '/tools', label: 'Back to the free tools' }
  if (await limited(`reminders-confirm:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const rows = await confirmReminders(new URL(req.url).searchParams.get('t') ?? '')
  if (!rows) return messagePage('Link expired', 'This confirmation link has expired or was already used. Ask for reminders again and use the newest email.', back, 410)
  return messagePage('Reminders on', `We’ll email you before ${rows.length === 1 ? 'this date' : `these ${rows.length} dates`}: ${rows.map(r => r.label).join(', ')}. Each reminder is sent once, with a one-click unsubscribe.`, back)
}

// Opening the emailed link only shows a button: mail scanners open every link, so a plain visit must not confirm a
// sign-up on the person's behalf (double opt-in must be the person's own action).
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Confirm your reminders', 'Press the button to turn your reminders on. Nothing is set up until you do.', url.pathname + url.search, 'Turn reminders on', { href: '/', label: 'Back to Hobwell' })
}
