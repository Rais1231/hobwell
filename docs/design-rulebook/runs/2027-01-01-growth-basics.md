# Run: angles beyond the 30 chapters, checked against other sources (1 January 2027)

Rais: look for angles more important than our rules (coming back, sharing), check with other sources what should
come first, and build what's missing. Branch v0/growth-basics, from main (2a88a3d).

## Sources searched
- Return visits: retention research (habit, triggers, "multiple lives": people come back when a goal returns).
- Word of mouth: Jonah Berger's STEPPS; referral research (shared rewards beat sender-only; referred customers are
  worth more over time); NPS is a poor predictor, so measure actual referrals.
- UK homeowners: 51% to 69% find trades through personal recommendation (several 2025 industry surveys; they differ).
- Marketplaces: liquidity first (a16z / Andrew Chen, the cold start problem): win the hard side (trades) first,
  use a single-player tool (the free check) to bring in the other side.
- Local search: Whitespark 2026 ranking factors (expert estimates): Google Business Profile about 32%, reviews about 20%.
- AI answers: Google's guidance (no special tricks) and citation studies (answers early, original data).
- Behavioural design: the Behavioural Insights Team's EAST (easy, attractive, social, timely).
- Fundamentals: Y Combinator / Paul Graham (talk to users, do things that don't scale, fit before growth);
  Sean Ellis (the 40% "very disappointed" test, used by Superhuman to steer).

## What the other sources changed
The first ranking put word of mouth first. Y Combinator, Sean Ellis and Andrew Chen agree that the first job is to
know people really want the product and to talk to them, and, for a marketplace, to win the hard side. Growth work
before that is premature. Rais skipped real homeowner tests (a walkthrough was done instead), so this is Hobwell's
biggest gap. New order:
1. Know whether people really want Hobwell, and talk to them (fit).
2. Win the trades (the hard side), by hand first.
3. Word of mouth.
4. Coming back (timely reminders tied to the homeowner's own job).
5. Local reputation (Hobwell's Google Business Profile and real reviews).
6. AI answers (mostly measuring; the site already does the basics).
7. EAST (social and timely are the thin parts).

## Checked before building (already on the site)
- The hard-side loop exists: "Ask them to get checked by Hobwell" on a company check sends the builder their claim
  link on WhatsApp.
- Sharing exists: "Send to someone" and "Share as a picture" on company checks; send or print the 4 checks.
The first angles page said there was no moment to pass Hobwell on; that was wrong, and is corrected.

## Built
The fit question on company checks (lib/pages/check-result.ts, lib/visitor-feedback.ts question 'pmf'):
"How would you feel if you could no longer use Hobwell?" (very / somewhat / not disappointed) plus an optional
"What's the main thing Hobwell does for you?". Shown once per browser, only after "Yes, it helped" and only to
people who have done at least 2 of the 4 checks (Sean Ellis: ask people who have really used it). Anonymous, note
scrubbed as before. Afterwards: "Message Rais on WhatsApp" (talking to users; nothing personal is stored by the
site). Added to MEASURES.md: 40% or more "very disappointed", read after at least 40 answers.
Tested with the request replaced in the page: hidden with 1 check, shown with 2, empty answer error and focus,
sends only answer and note, not asked twice. Runner scripts at 7 sizes on a company check: no fails.

## For Rais (can't be built on the site)
- Talk to 5 homeowners who used a check this month (the fit question's WhatsApp link will bring some).
- Recruit the first trades in High Wycombe by hand; the founding free jobs already act as a minimum guarantee.
- Set up Hobwell's Google Business Profile; ask happy users for a real review.
