import 'server-only'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import { quoteJobs, type QuoteJob } from '@/lib/quote-check'

// "Survey to quotes": a house buyer's survey (RICS Level 2 or 3, a HomeBuyer report, a building survey) turned into
// the list of work it points to, each with a typical UK price range, so they can renegotiate before exchange and
// then send the work to checked trades. The browser reads the PDF; only its text comes here, and nothing is stored.
//
// The AI model only finds the problems and picks the closest job from Hobwell's own price list. Every price comes
// from that list (public/hobwell/quote-jobs.js), never from the model, and anything it can't match stays unpriced.

const MODEL = 'anthropic/claude-sonnet-5.5'
export const MAX_SURVEY_TEXT = 80_000

export type SurveyItem = {
  problem: string
  where: string
  urgency: 'urgent' | 'soon' | 'check'
  note: string
  job: Pick<QuoteJob, 'name' | 'slug' | 'low' | 'high' | 'trade'> | null
}

export type SurveyResult = { isSurvey: boolean; items: SurveyItem[]; total: { low: number; high: number; priced: number } }

const SYSTEM = `You read UK home survey reports (RICS Home Survey Level 2 or 3, HomeBuyer Reports, building surveys, condition reports) for a house buyer.
List each problem in the report that needs work, an expert to look at it, or a test. Use the report's own condition ratings where it has them: rating 3 (or "serious", "urgent", "repair now") is "urgent"; rating 2 (or "repair soon", "maintenance") is "soon"; anything it says should be investigated or tested by a specialist (electrics test, damp survey, drain survey, timber, structural engineer) is "check". Leave out items rated 1 or "no repair needed", legal matters for the conveyancer, and general advice.
For each item:
- problem: what's wrong, in plain words a buyer understands, at most 15 words.
- where: the part of the house (e.g. "Main roof", "Rear bathroom", "Chimney stack"), at most 6 words.
- job: the slug of the closest job from the list below, only when it really is the same work; otherwise "none". Never stretch a match.
- note: one short sentence from the report that explains it, in plain words, at most 25 words. No prices.
Only list problems the report actually describes. Never invent anything. At most 25 items, most serious first.
If the text isn't a home survey or condition report, set isSurvey to false and return no items.`

export async function readSurvey(text: string): Promise<SurveyResult> {
  const jobs = await quoteJobs()
  const slugs = jobs.map(j => j.slug)
  const schema = z.object({
    isSurvey: z.boolean(),
    items: z
      .array(
        z.object({
          problem: z.string(),
          where: z.string(),
          urgency: z.enum(['urgent', 'soon', 'check']),
          job: z.string(),
          note: z.string(),
        }),
      )
      .max(25),
  })
  const { output } = await generateText({
    model: MODEL,
    system: `${SYSTEM}\n\nJobs (slug: name):\n${jobs.map(j => `${j.slug}: ${j.name}`).join('\n')}`,
    prompt: text.slice(0, MAX_SURVEY_TEXT),
    output: Output.object({ schema }),
    maxOutputTokens: 4000,
  })
  const bySlug = new Map(jobs.map(j => [j.slug, j]))
  const clip = (v: string, n: number) => v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
  const items: SurveyItem[] = (output.isSurvey ? output.items : [])
    .filter(i => i.problem.trim())
    .slice(0, 25)
    .map(i => {
      const job = slugs.includes(i.job) ? bySlug.get(i.job) ?? null : null
      return {
        problem: clip(i.problem, 160),
        where: clip(i.where, 60),
        urgency: i.urgency,
        note: clip(i.note, 240),
        job: job ? { name: job.name, slug: job.slug, low: job.low, high: job.high, trade: job.trade } : null,
      }
    })
  const priced = items.filter(i => i.job)
  return {
    isSurvey: output.isSurvey && items.length > 0,
    items,
    total: { low: priced.reduce((s, i) => s + (i.job?.low ?? 0), 0), high: priced.reduce((s, i) => s + (i.job?.high ?? 0), 0), priced: priced.length },
  }
}
