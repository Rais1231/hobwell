import { botResponse, isBot } from '@/lib/bot-protection'
import { checkPhone } from '@/lib/check/phone-lookup'
import { clientIp, limited } from '@/lib/rate-limit'

// GET ?n=07700 900123 → what kind of number it is, and the checked Hobwell business it belongs to, if that business
// allows it. Tightly limited, so it can't be used to work through numbers.
export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get('n') ?? '').slice(0, 30)
  if (await isBot()) return botResponse()
  if (await limited(`check-phone:${clientIp(req)}`, 20)) return Response.json({ error: 'rate-limited' }, { status: 429 })
  const r = await checkPhone(raw)
  if (!r) return Response.json({ error: 'bad-number' }, { status: 400 })
  return Response.json(r, { headers: { 'Cache-Control': 'no-store' } })
}
