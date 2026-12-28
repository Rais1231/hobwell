import { countDaily } from '@/lib/daily-count'
import { clientIp, limited } from '@/lib/rate-limit'

// "Would you use deposit protection?" on bigger quote checks (lib/pages/quote-check.ts): a yes or no, counted by
// day, so Hobwell can see real demand before deciding whether to offer it. Nothing else is stored.
export async function POST(req: Request) {
  if (await limited(`deposit-interest:${clientIp(req)}`, 5, 3600)) return Response.json({ ok: true })
  let answer: unknown = null
  try {
    answer = ((await req.json()) as { answer?: unknown })?.answer
  } catch {}
  if (answer !== 'yes' && answer !== 'no') return Response.json({ error: 'answer' }, { status: 400 })
  await countDaily(`deposit:${answer}`)
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
