import 'server-only'
import { and, count, desc, eq, gte, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { visitorFeedback } from '@/lib/db/schema'

// The one-question visitor survey: a single, skippable question at the moment someone might give up. Answers are
// anonymous (no account, email or IP is stored) and only the team sees them, in the weekly growth advisor.

export const QUESTIONS = {
  'brief-not-sent': {
    page: '/brief',
    text: 'Is anything stopping you sending this today?',
    answers: {
      // The visitor sees these short labels (public/hobwell/brief.html); keep the two in step.
      'just-looking': 'Just looking for now',
      price: 'The price or fee',
      account: 'Making an account',
      details: 'Sharing my details',
      unclear: 'What happens next',
      other: 'Something else',
    },
  },
} as const

type QuestionKey = keyof typeof QUESTIONS
const NOTE_MAX = 300

/** Free text, without anything that could identify or contact someone. */
export function scrubNote(value: unknown) {
  if (typeof value !== 'string') return null
  const note = value
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(?:\+?\d[\s()-]?){9,}/g, '[number]')
    // A full postcode narrows it to a street, so only the district is kept.
    .replace(/\b([A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}\b/gi, '$1')
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NOTE_MAX)
  return note || null
}

export function parseFeedback(body: Record<string, unknown>) {
  const question = typeof body.question === 'string' && body.question in QUESTIONS ? (body.question as QuestionKey) : null
  if (!question) return null
  const answers = QUESTIONS[question].answers as Record<string, string>
  const answer = typeof body.answer === 'string' && Object.hasOwn(answers, body.answer) ? body.answer : null
  if (!answer) return null
  return { question, answer, note: scrubNote(body.note), page: QUESTIONS[question].page }
}

export async function saveFeedback(entry: NonNullable<ReturnType<typeof parseFeedback>>) {
  await db.insert(visitorFeedback).values(entry)
}

/** For the weekly growth advisor: how people answered over the last 7 and 28 days, and a few recent notes. */
export async function feedbackSummary(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000)
  const monthAgo = new Date(now.getTime() - 28 * 86_400_000)
  return Promise.all(
    (Object.keys(QUESTIONS) as QuestionKey[]).map(async key => {
      const answers = QUESTIONS[key].answers as Record<string, string>
      const tally = (since: Date) =>
        db
          .select({ answer: visitorFeedback.answer, n: count() })
          .from(visitorFeedback)
          .where(and(eq(visitorFeedback.question, key), gte(visitorFeedback.createdAt, since)))
          .groupBy(visitorFeedback.answer)
      const [week, month, notes] = await Promise.all([
        tally(weekAgo),
        tally(monthAgo),
        db
          .select({ answer: visitorFeedback.answer, note: visitorFeedback.note })
          .from(visitorFeedback)
          .where(and(eq(visitorFeedback.question, key), isNotNull(visitorFeedback.note), gte(visitorFeedback.createdAt, monthAgo)))
          .orderBy(desc(visitorFeedback.createdAt))
          .limit(8),
      ])
      const named = (rows: { answer: string; n: number }[]) => Object.fromEntries(rows.map(r => [answers[r.answer] ?? r.answer, r.n]))
      return {
        question: QUESTIONS[key].text,
        page: QUESTIONS[key].page,
        last7Days: named(week),
        last28Days: named(month),
        recentNotes: notes.map(n => `${answers[n.answer] ?? n.answer}: ${n.note}`),
      }
    }),
  )
}
