import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { confirmAlert } from '@/lib/recruitment'

// The link in the confirmation email. Works without signing in; the token only ever went to that inbox.
export async function GET(req: Request) {
  if (await limited(`job-alert-confirm:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', { href: '/jobs-waiting', label: 'Back to jobs waiting' }, 429)
  const alert = await confirmAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!alert) return messagePage('That link didn’t work', 'It may be more than 7 days old, or already used. You can sign up again in a few seconds.', { href: '/jobs-waiting#alerts', label: 'Sign up for job alerts' }, 400)
  return messagePage(
    'Job alerts are on',
    `We’ll email you when homeowners in ${alert.districts.join(', ')} post a ${alert.service.toLowerCase()} job that no checked professional is free for. At most once a day.`,
    { href: '/business', label: 'Join Hobwell to be sent jobs directly' },
  )
}
