import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

// Server side of "Is this quote fair?". Prices come from public/hobwell/quote-jobs.js, the one list the /tools
// checker, the homepage form and company pages share, and the verdict rules match /tools exactly, so every
// version of the checker gives the same answer.
//
// The ranges are typical UK prices from published trade price guides, so results always say "typical UK range",
// never a local average. Nothing is stored: the job and price live only in the shareable link.

/** `source` is the cost guide a bigger job's range comes from, shown with the result. */
export type QuoteJob = { name: string; slug: string; low: number; high: number; trade: string; source: string | null }

let jobs: Promise<QuoteJob[]> | null = null
export function quoteJobs() {
  jobs ??= readFile(path.join(process.cwd(), 'public/hobwell/quote-jobs.js'), 'utf8')
    .then(text =>
      [...text.matchAll(/\['([^']+)',\s*(\d+),\s*(\d+),\s*'([a-z]+)'(?:,\s*'(https:\/\/[^']+)')?\]/g)].map(m => ({
        name: m[1],
        slug: m[1].toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        low: Number(m[2]),
        high: Number(m[3]),
        trade: m[4],
        source: m[5] ?? null,
      })),
    )
    .catch(() => [])
  return jobs
}

export type QuoteCheck = {
  job: QuoteJob
  price: number
  london: boolean
  urgent: boolean
  low: number
  high: number
  verdict: string
  headline: string
  detail: string
  /** e.g. "33% above the top of the typical UK range"; null when within it. */
  gap: string | null
  tone: 'good' | 'fair' | 'high' | 'low'
  questions: string[]
}

const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

/** Reads ?job=&price=&london=&urgent= (job by slug or exact name). Null if there's nothing valid to check. */
export async function checkFromParams(params: URLSearchParams): Promise<QuoteCheck | null> {
  const list = await quoteJobs()
  const wanted = (params.get('job') ?? '').slice(0, 80)
  const job = list.find(j => j.slug === wanted || j.name === wanted)
  const price = Number((params.get('price') ?? '').replace(/[£,\s]/g, ''))
  if (!job || !Number.isFinite(price) || price < 1 || price > 100_000) return null
  const london = params.get('london') === '1' || params.get('london') === 'on'
  const urgent = params.get('urgent') === '1' || params.get('urgent') === 'on'

  // Same adjustments and rounding as /tools.
  let factor = london ? 1.2 : 1
  if (urgent) factor *= 1.5
  const low = Math.round((job.low * factor) / 5) * 5
  const high = Math.round((job.high * factor) / 5) * 5
  const p = Math.round(price)

  // Same thresholds and wording as verdictFor in /tools.
  const [verdict, detail, tone]: [string, string, QuoteCheck['tone']] =
    p < low * 0.7
      ? ['Unusually low', 'Well below the usual range. Check what’s excluded: parts, VAT, call-out or disposal. Very low prices can be a way in for extra charges later.', 'low']
      : p < low
        ? ['A good price', 'Below the usual range. Worth confirming exactly what’s included before you agree.', 'good']
        : p <= high
          ? ['Fair', 'Right in the usual range for this job.', 'fair']
          : p <= high * 1.3
            ? ['On the high side', 'Above the usual range. It may be justified by access, parts or timing, so ask what’s driving the price.', 'high']
            : ['High: ask why', 'Well above the usual range. Ask for an itemised quote, and get a second one before you agree.', 'high']
  const headline = verdict === 'Fair' ? `${money(p)} looks fair` : verdict === 'High: ask why' ? `${money(p)} is high. Ask why` : `${money(p)} is ${verdict.toLowerCase()}`
  const gap = p > high ? `${Math.round(((p - high) / high) * 100)}% above the top of the typical UK range` : p < low ? `${Math.round(((low - p) / low) * 100)}% below the bottom of the typical UK range` : null

  const questions = ['Does the price include parts, labour and VAT?', 'Is there a call-out, minimum or disposal charge?', 'How long is the work guaranteed for, and is that in writing?', 'When can you start, and how long will it take?']
  if (job.trade === 'heating') questions.push('Can I see your Gas Safe ID card? (Required for any work on a gas boiler.)')
  if (job.trade === 'electrical') questions.push('Are you registered with a scheme such as NICEIC or NAPIT, and will I get a certificate?')
  if (job.trade === 'glazing') questions.push('Are you FENSA or CERTASS registered, so I get a certificate for replacement windows and doors?')
  if (p > high) questions.unshift('Could you itemise the quote so I can see what’s driving the price?')
  if (p < low * 0.7) questions.unshift('Is anything not included that might be added later?')

  return { job, price: p, london, urgent, low, high, verdict, headline, detail, gap, tone, questions }
}

/** The canonical shareable link for a result. */
export const resultQuery = (c: QuoteCheck) => {
  const q = new URLSearchParams({ job: c.job.slug, price: String(c.price) })
  if (c.london) q.set('london', '1')
  if (c.urgent) q.set('urgent', '1')
  return q.toString()
}
