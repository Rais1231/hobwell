import { countDaily } from '@/lib/daily-count'
import { clientIp, limited } from '@/lib/rate-limit'
import { MAX_QUOTES, MAX_QUOTE_TEXT, compareQuotes } from '@/lib/quote-compare'
import { jobSlug } from '@/lib/quote-check'

// POST { quotes: string[2..3], job?: slug } → each quote's company, price and fair-price verdict
// (lib/quote-compare.ts). Only the text arrives (the browser reads PDFs), and nothing is stored.
export const maxDuration = 30

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { quotes?: unknown; job?: unknown } | null
  const quotes = Array.isArray(body?.quotes) ? body.quotes.filter((q): q is string => typeof q === 'string').map(q => q.replace(/\u0000/g, '').trim()).filter(Boolean) : []
  if (quotes.length < 2 || quotes.length > MAX_QUOTES) return json({ error: 'need-two' }, 400)
  if (quotes.some(q => q.length > MAX_QUOTE_TEXT * 2)) return json({ error: 'too-long' }, 413)
  const job = typeof body?.job === 'string' && body.job === jobSlug(body.job) && body.job.length <= 80 ? body.job : null
  if ((await limited(`compare:${clientIp(req)}`, 10, 3600)) || (await limited('compare:all', 1500, 86_400))) return json({ error: 'rate-limited' }, 429)
  try {
    const results = await compareQuotes(quotes, job)
    await countDaily('compare:run')
    return json({ quotes: results })
  } catch (error) {
    console.warn('[quote-compare] failed:', error instanceof Error ? error.message : error)
    return json({ error: 'failed' }, 502)
  }
}
