import { confirmPage, messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { unsubscribeAlert } from '@/lib/recruitment'

// One-click unsubscribe from job alerts. Deletes the sign-up. Works without signing in.
// The button on the page above, and mail apps' own one-click "Unsubscribe", both land here.
export async function POST(req: Request) {
  if (await limited(`job-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', { href: '/', label: 'Go to Hobwell' }, 429)
  const done = await unsubscribeAlert(new URL(req.url).searchParams.get('t') ?? '')
  return done
    ? messagePage('Job alerts are off', 'You won’t get job alert emails from Hobwell any more, and we’ve deleted your sign-up.', { href: '/jobs-waiting#alerts', label: 'Changed your mind? Sign up again' })
    : messagePage('Already unsubscribed', 'This link has already been used, or the sign-up no longer exists. You won’t get job alerts from it.', { href: '/', label: 'Go to Hobwell' })
}

// Opening the link only asks for confirmation: mail scanners and link previews open every link in an email, so a plain
// visit must never change anything (RFC 8058, OWASP). The button posts to this same address.
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Stop these job alerts?', 'Press the button to stop them. Nothing changes until you do.', url.pathname + url.search, 'Stop the emails', { href: '/', label: 'Back to Hobwell' })
}
