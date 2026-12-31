import { unsubscribeAlert } from '@/lib/doorstep'
import { confirmPage, messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

// One click from any warning email. Deletes the alert.
// The button on the page above, and mail apps' own one-click "Unsubscribe", both land here.
export async function POST(req: Request) {
  const back = { href: '/doorstep', label: 'Back to doorstep warnings' }
  if (await limited(`doorstep-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'These warnings have already been turned off, so you won’t get any more.', back)
  return messagePage('Warnings stopped', `You won’t get any more doorstep warnings for ${removed.district}. We’ve deleted your sign-up.`, back)
}

// Opening the link only asks for confirmation: mail scanners and link previews open every link in an email, so a plain
// visit must never change anything (RFC 8058, OWASP). The button posts to this same address.
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Stop these doorstep warnings?', 'Press the button to stop them. Nothing changes until you do.', url.pathname + url.search, 'Stop the emails', { href: '/', label: 'Back to Hobwell' })
}
