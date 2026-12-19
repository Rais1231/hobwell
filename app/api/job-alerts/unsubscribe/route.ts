import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { unsubscribeAlert } from '@/lib/recruitment'

// One-click unsubscribe from job alerts. Deletes the sign-up. Works without signing in.
export async function GET(req: Request) {
  if (await limited(`job-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', { href: '/', label: 'Go to Hobwell' }, 429)
  const done = await unsubscribeAlert(new URL(req.url).searchParams.get('t') ?? '')
  return done
    ? messagePage('Job alerts are off', 'You won’t get job alert emails from Hobwell any more, and we’ve deleted your sign-up.', { href: '/jobs-waiting#alerts', label: 'Changed your mind? Sign up again' })
    : messagePage('Already unsubscribed', 'This link has already been used, or the sign-up no longer exists. You won’t get job alerts from it.', { href: '/', label: 'Go to Hobwell' })
}
