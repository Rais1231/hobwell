import { unsubscribeCompanyAlert } from '@/lib/company-alerts'
import { messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

// One click from any alert email. Deletes the alert.
export async function GET(req: Request) {
  const back = { href: '/tools/company-watch', label: 'Back to company alerts' }
  if (await limited(`company-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeCompanyAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'This alert has already been removed, so you won’t get any more emails about it.', back)
  return messagePage('Alert stopped', `You won’t get any more emails about ${removed.name}. We’ve deleted the alert.`, back)
}
