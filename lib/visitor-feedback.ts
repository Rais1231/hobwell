import 'server-only'
import { and, count, desc, eq, gte, isNotNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { visitorFeedback } from '@/lib/db/schema'
import { scrubNote } from '@/lib/scrub'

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
  // Asked under every company check on the redesigned homepage (public/hobwell/index.html): the "happiness" signal
  // in docs/homepage-redesign/MEASURES.md. Keep the labels in step with the buttons there.
  'check-useful': {
    page: '/',
    text: 'Was this check useful?',
    answers: {
      useful: 'Yes, it helped',
      unclear: 'Not sure what it means',
      missing: 'It didn’t answer my question',
    },
  },
  // "Did this guide answer your question?" at the end of each guide (lib/pages/guide-page.ts); the note is the guide.
  'guide-useful': {
    page: '/guides',
    text: 'Did this guide answer your question?',
    answers: { yes: 'Yes', no: 'No' },
  },
  // "Did this answer your question?" under each answer on /help (lib/pages/help-page.ts); the note is the question.
  'help-useful': {
    page: '/help',
    text: 'Did this answer your question?',
    answers: { yes: 'Yes', no: 'No' },
  },
  // The same question at the end of "Before you pay" on every company check page (lib/pages/check-result.ts), kept
  // apart from the homepage's so the two can be compared. Keep the labels in step with the buttons there.
  // The product-market fit question (Sean Ellis; runs/2027-01-01-growth-basics.md): asked once, only to people who said a
  // check helped and have done at least 2 of the 4 checks. 40% or more "very" is the sign people really want Hobwell.
  // The note is the optional "main thing Hobwell does for you".
  pmf: {
    page: '/check/<number>',
    text: 'How would you feel if you could no longer use Hobwell?',
    answers: {
      very: 'Very disappointed',
      somewhat: 'Somewhat disappointed',
      not: 'Not disappointed',
    },
  },
  'result-useful': {
    page: '/check/<number>',
    text: 'Was this check useful?',
    answers: {
      useful: 'Yes, it helped',
      unclear: 'Not sure what it means',
      missing: 'It didn’t answer my question',
    },
  },
} as const

type QuestionKey = keyof typeof QUESTIONS

export function parseFeedback(body: Record<string, unknown>) {
  const question = typeof body.question === 'string' && Object.hasOwn(QUESTIONS, body.question) ? (body.question as QuestionKey) : null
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
