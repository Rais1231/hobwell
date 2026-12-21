import { clientIp, limited } from '@/lib/rate-limit'
import { parseFeedback, saveFeedback } from '@/lib/visitor-feedback'

// The one-question visitor survey (lib/visitor-feedback.ts). Anonymous; only the team sees the answers.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  // The IP is only the rate-limit key; it's never stored with the answer.
  if (await limited(`feedback:${clientIp(req)}`, 3, 86_400)) return json({ error: 'rate-limited' }, 429)
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const entry = parseFeedback(body)
  if (!entry) return json({ error: 'bad-answer' }, 400)
  await saveFeedback(entry)
  return json({ ok: true })
}
