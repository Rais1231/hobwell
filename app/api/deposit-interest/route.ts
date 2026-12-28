import { countDaily } from '@/lib/daily-count'
import { clientIp, limited } from '@/lib/rate-limit'

// "What would make you more confident?" on bigger quote checks (lib/pages/quote-check.ts): deposit protection, an
// insurance-backed guarantee or neither, counted by day, so Hobwell sees real demand before approaching a regulated
// partner. Nothing else is stored.
export async function POST(req: Request) {
  if (await limited(`deposit-interest:${clientIp(req)}`, 5, 3600)) return Response.json({ ok: true })
  let answer: unknown = null
  try {
    answer = ((await req.json()) as { answer?: unknown })?.answer
  } catch {}
  if (answer !== 'protection' && answer !== 'guarantee' && answer !== 'neither') return Response.json({ error: 'answer' }, { status: 400 })
  await countDaily(`deposit:${answer}`)
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
