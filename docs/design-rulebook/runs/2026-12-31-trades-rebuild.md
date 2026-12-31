# Run: For trades rebuilt from scratch (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. Nothing from the old /business page.

## Evidence: what trades search (Google UK suggestions, 31 Dec 2026)
"how to get more work as a plumber", "how to get work as a self employed plumber", "how do builders find work",
"is Checkatrade worth it for tradesmen", "MyBuilder cost per month", "how does MyBuilder make money".
So trades come asking two things: how to get more work, and what it costs compared with the sites they know.

## Headline (chapter 12, scored 1 to 5 on clarity, their words, difference, truth, length)
| Candidate | Clear | Their words | Different | True | Short | Total |
| --- | --- | --- | --- | --- | --- | --- |
| Get local jobs. Pay only when you’re chosen. | 5 | 4 | 5 | 5 | 5 | 24 |
| More local work, without paying for leads | 4 | 5 | 4 | 5 | 5 | 23 |
| Win local jobs from homeowners who’ve checked you | 4 | 3 | 4 | 4 | 4 | 19 |
Winner first; the runner-up's "paying for leads" (the trades' own phrase) went into the line under it.

## Every fact, from the code that runs it
| Shown | Source |
| --- | --- |
| Fees £9 / £25 / £49 / £95 by quote total, with the bands | lib/match-fees.ts MATCH_FEE_BANDS (read live) |
| Charged only when the homeowner chooses the quote | lib/matching.ts chooseQuote |
| Full refund if the homeowner doesn't get in touch within 7 days | lib/matching.ts reportNoReply (7 to 30 days) |
| No fee on repeat work from won customers | lib/matching.ts (rebook directly, no fee) |
| Up to 3 checked trades per job, least busy first, nobody can pay to be first | lib/matching.ts matching rules |
| Postcode area only until chosen | lib/matching.ts (district and town, never the address) |
| Asked for by name: the job alone for 2 days | lib/matching.ts createBrief / expandDirectRequests |
| Join: trades, areas, phone; ID and insurance checked by a person; a card | lib/matching.ts readiness, lib/credentials.ts BASE_CREDENTIALS |
| First 20 businesses, no fee on first 3 jobs, places left | lib/founding.ts (count read live; hidden when none left, R-029) |
| No membership | no subscription billing exists in the code |

## Structure (chapter 28, Y-045 to Y-052)
Costs first with a worked example (Y-046), what they never pay for (Y-047), how jobs reach them and why nobody can pay
to be first (Y-048), 3 steps to join (Y-049), questions from their searches (Y-050). Y-051 proof from real builders:
none yet, so none shown. Open: how long the ID and insurance check takes (Y-049 asks for time; needs Rais).

Runner fixes: type.js handles pages without every heading level; colour.js handles pages with no text links.
Checks at 390 and 1440: pass except W-022 on "Join Hobwell" (a name), I-036, L-018.

## 31 Dec: old features carried over, then swapped live (/business now serves this page)
Every feature of the old /business page kept, with new words and facts from code:
- Paid business support: the 4 card packages with names, prices and contents read from lib/support-orders.ts (the
  list the server charges from), admin support by email, the booking form to Stripe Checkout, "start now" consent,
  the ?paid= thank-you and ?cancelled= note (Stripe returns to /business#forms), 14-day cancellation, not-regulated-
  advice note, Google listing promise (3 working days, lib/google-promise.ts).
- Arrivals: ?claim= (stored as hobwell-claim for the profile page, join link carries the claim, ask count from
  /api/check/ask), ?invite= with service and district (only Hobwell's own SERVICES), ?quoted=.
- Fee calculator (same bands and "<" rule as lib/match-fees.ts), the Checked badge and share link, sign in, jobs
  waiting near you, and FAQ answers for registrations, getting paid and who owns the customer.
- Now indexable (the old page was). Tested: booking form with a mocked checkout (no real payment), claim arrival,
  calculator, at 390 and 1440.
