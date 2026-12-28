import 'server-only'
import { checkFromParams } from '@/lib/quote-check'
import { analyseQuote } from '@/lib/quote-inbox'

// "Compare quotes" (/quote-compare): two or three quotes for the same job, side by side. Each one gets the same
// checks the quote inbox makes (lib/quote-inbox.ts): which company it's from and its standing on the register,
// the quoted total, and that price against Hobwell's typical UK range. The browser adds the wording checks from
// quote-rules.js. Nothing from the quotes is stored.

export const MAX_QUOTES = 3
export const MAX_QUOTE_TEXT = 30_000

export type ComparedQuote = {
  company: { number: string; name: string; trading: boolean; label: string; warnings: string[]; onHobwell: boolean } | null
  price: number | null
  check: { job: string; low: number; high: number; tone: 'good' | 'fair' | 'high' | 'low'; verdict: string; gap: string | null } | null
  claims: string[]
  readable: boolean
}

export async function compareQuotes(texts: string[], jobSlug: string | null): Promise<ComparedQuote[]> {
  return Promise.all(
    texts.map(async text => {
      const a = await analyseQuote(text.slice(0, MAX_QUOTE_TEXT))
      // Same job for every quote when the visitor picked one, so the verdicts compare like with like.
      const check = jobSlug && a.price ? await checkFromParams(new URLSearchParams({ job: jobSlug, price: String(a.price) })) : a.check
      return {
        company: a.company ? { number: a.company.number, name: a.company.name, trading: a.company.trading, label: a.company.label, warnings: a.company.warnings, onHobwell: a.company.onHobwell } : null,
        price: a.price,
        check: check ? { job: check.job.name, low: check.low, high: check.high, tone: check.tone, verdict: check.verdict, gap: check.gap } : null,
        claims: a.claims.slice(0, 4),
        readable: a.readable,
      }
    }),
  )
}
