import { unsubscribeAlert } from '@/lib/doorstep'
import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

// One click from any warning email. Deletes the alert.
export async function GET(req: Request) {
  const back = { href: '/doorstep', label: 'Back to doorstep warnings' }
  if (await limited(`doorstep-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'These warnings have already been turned off, so you won’t get any more.', back)
  return messagePage('Warnings stopped', `You won’t get any more doorstep warnings for ${removed.district}. We’ve deleted your sign-up.`, back)
}
