import { countDaily } from '@/lib/daily-count'
import { clientIp, limited } from '@/lib/rate-limit'
import { MAX_SURVEY_TEXT, readSurvey } from '@/lib/survey-check'

// POST { text } → the work a house survey points to, with typical price ranges (lib/survey-check.ts). The browser
// reads the PDF, so only its text arrives here. Nothing is stored. Tight limits: each check is an AI call.
export const maxDuration = 60

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null
  const text = typeof body?.text === 'string' ? body.text.replace(/\u0000/g, '').trim() : ''
  if (text.length < 400) return json({ error: 'too-short' }, 400)
  if (text.length > MAX_SURVEY_TEXT * 3) return json({ error: 'too-long' }, 413)
  if ((await limited(`survey:${clientIp(req)}`, 5, 3600)) || (await limited('survey:all', 300, 86_400))) return json({ error: 'rate-limited' }, 429)
  try {
    const result = await readSurvey(text)
    await countDaily(result.isSurvey ? 'survey:read' : 'survey:not-a-survey')
    return json(result)
  } catch (error) {
    console.warn('[survey-check] failed:', error instanceof Error ? error.message : error)
    return json({ error: 'failed' }, 502)
  }
}
