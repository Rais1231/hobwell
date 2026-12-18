import type { Signal } from './signals'

export type Question = { id: string; text: string; from: string | null }

const FROM_SIGNAL: Record<string, string> = {
  status: 'Companies House doesn’t show your company as active. Which company would I actually be paying, and what’s its number?',
  'strike-off': 'Companies House has proposed striking your company off. Is that being sorted, and by when?',
  insolvency: 'The record shows an insolvency history. What happened, and what’s different now?',
  undeliverable: 'Post to your registered address is being returned. Which address should official letters go to?',
  disputed: 'Your registered address is disputed. Which address do you actually trade from?',
  'accounts-overdue': 'Your accounts are overdue at Companies House. When will they be filed?',
  'cs-overdue': 'Your confirmation statement is overdue. Is that in hand?',
  new: 'You set up recently. Could you share a couple of recent jobs or references I can contact?',
  renamed: 'You changed your company name in the last year. What did you trade as before, and why the change?',
  churn: 'There have been several director changes this year. Who is responsible for my job?',
  disq: 'A director’s name matches the disqualified directors list. Is that the same person?',
  'pays-late': 'You pay suppliers slowly on average. Could that hold up materials or subcontractors on my job?',
  'food-low': 'Your food hygiene rating is low. What’s changed since the last inspection?',
}

const ALWAYS: Question[] = [
  { id: 'written-price', text: 'Can you put the full price in writing before you start?', from: null },
  { id: 'insurance', text: 'Are you insured for this work, and can I see the certificate?', from: null },
  { id: 'deposit', text: 'Is there a deposit, how much, and what does it cover?', from: null },
]

export function questionsFor(signals: Signal[]): Question[] {
  const specific = signals
    .filter(s => s.severity !== 'good' && FROM_SIGNAL[s.id])
    .map(s => ({ id: s.id, text: FROM_SIGNAL[s.id], from: s.title }))
  return [...specific, ...ALWAYS]
}
