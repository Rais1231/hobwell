import { messagePage } from '@/lib/pages/message'
import { planningUnsubscribeValid, unsubscribePlanning } from '@/lib/planning'
import { clientIp, limited } from '@/lib/rate-limit'

// One click from any planning approvals email (lib/planning.ts). Signed per business, so a link only works for its own.
export async function GET(req: Request) {
  const back = { href: '/trade', label: 'Go to your business account' }
  if (await limited(`planning-unsubscribe:${clientIp(req)}`, 30)) return messagePage('Please try again shortly', 'Too many requests just now.', back, 429)
  const params = new URL(req.url).searchParams
  const userId = (params.get('u') ?? '').slice(0, 100)
  if (!planningUnsubscribeValid(userId, (params.get('t') ?? '').slice(0, 64))) return messagePage('That link didn’t work', 'Open the link from your most recent planning email, or email hello@hobwell.co.uk and we’ll stop them for you.', back, 400)
  await unsubscribePlanning(userId)
  return messagePage('Planning emails stopped', 'You won’t get the Monday email of planning approvals any more. Everything else about your account stays the same.', back)
}
