import { confirmPage, messagePage } from '@/lib/pages/message'
import { planningUnsubscribeValid, unsubscribePlanning } from '@/lib/planning'
import { clientIp, limited } from '@/lib/rate-limit'

// One click from any planning approvals email (lib/planning.ts). Signed per business, so a link only works for its own.
// The button on the page above, and mail apps' own one-click "Unsubscribe", both land here.
export async function POST(req: Request) {
  const back = { href: '/trade', label: 'Go to your business account' }
  if (await limited(`planning-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const params = new URL(req.url).searchParams
  const userId = (params.get('u') ?? '').slice(0, 100)
  if (!planningUnsubscribeValid(userId, (params.get('t') ?? '').slice(0, 64))) return messagePage('That link didn’t work', 'Open the link from your most recent planning email, or email hello@hobwell.co.uk and we’ll stop them for you.', back, 400)
  await unsubscribePlanning(userId)
  return messagePage('Planning emails stopped', 'You won’t get the Monday email of planning approvals any more. Everything else about your account stays the same.', back)
}

// Opening the link only asks for confirmation: mail scanners and link previews open every link in an email, so a plain
// visit must never change anything (RFC 8058, OWASP). The button posts to this same address.
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Stop the planning approvals emails?', 'Press the button to stop them. Nothing changes until you do.', url.pathname + url.search, 'Stop the emails', { href: '/', label: 'Back to Hobwell' })
}
