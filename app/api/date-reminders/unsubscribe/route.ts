import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'
import { unsubscribeReminders } from '@/lib/date-reminders'

// One click from any reminder email. Deletes every reminder from that sign-up.
export async function GET(req: Request) {
  const back = { href: '/tools', label: 'Back to the free tools' }
  if (await limited(`reminders-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeReminders(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'These reminders have already been removed, so you won’t get any more.', back)
  return messagePage('Reminders stopped', 'You won’t get any more of these reminders. We’ve deleted them.', back)
}
