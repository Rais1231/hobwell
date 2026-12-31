import { unsubscribeCompanyAlert } from '@/lib/company-alerts'
import { confirmPage, messagePage } from '@/lib/pages/message'
import { clientIp, limited } from '@/lib/rate-limit'

const back = { href: '/tools/company-watch', label: 'Back to company alerts' }

// Opening the link from an email only asks for confirmation: mail scanners and link previews open every link, so a
// plain visit must never delete anything (RFC 8058, OWASP). One press of the button sends the POST below.
export async function GET(req: Request) {
  if (await limited(`company-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const token = new URL(req.url).searchParams.get('t') ?? ''
  return confirmPage('Stop watching this company?', 'You won’t get any more emails about it, and we’ll delete the alert.', `/api/company-alerts/unsubscribe?t=${encodeURIComponent(token)}`, 'Stop the emails', back)
}

// The confirmation button, and mail apps' own one-click "Unsubscribe" (List-Unsubscribe-Post), both land here.
export async function POST(req: Request) {
  if (await limited(`company-alert-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const removed = await unsubscribeCompanyAlert(new URL(req.url).searchParams.get('t') ?? '')
  if (!removed) return messagePage('Already stopped', 'This alert has already been removed, so you won’t get any more emails about it.', back)
  return messagePage('Alert stopped', `You won’t get any more emails about ${removed.name}. We’ve deleted the alert.`, back)
}
