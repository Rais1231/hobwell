# Run: batch 6, About, Contact, Help and Accessibility (1 January 2027)

HANDOVER C2, batch 6. Both lenses. Branch v0/about-pages-full-check, stacked on v0/local-pages-full-check (#289).

## How it was checked
4 runner scripts at 7 sizes on all 4 pages: no fails at first. Then with every Help answer opened (closed
<details> hid 2 problems from the first run), and the pages' claims read against each other and the code.

## Problems found and fixed
1. Help, Section 75 (W-044): "Paid over £100 by credit card?" It's the job's price that must be over £100; now "Paid
   by credit card for a job over £100?" (same slip fixed on the homepage and company pages earlier today).
2. Help, W-050 and W-002 (visible only with answers open): the deposit answer was 7 sentences in one paragraph, now
   3 short paragraphs; a 29-word sentence in the complaint answer split in two.
3. Accessibility statement out of date (W-046, A-092): "Updated/last tested 31 December 2026" now 1 January 2027;
   "at phone and laptop sizes" now "at 7 screen sizes"; "Some older pages haven't been redesigned yet" now names
   them: "The privacy page and the job price pages haven't been redesigned yet."

## Found, not fixed here (new work for the list)
The job price pages are still on the old design: /cost and all 56 /cost/<job> pages (noindex, but linked from the
town pages' "Prices for every job"). Only /privacy was meant to stay old (it waits for Rais's legal answers). Checked
every public page type for the old stylesheet (vendor/hobwell.css): only /privacy and /cost remain.

## Pass
Contact: what each channel is best for (WhatsApp for a photo of a quote, email for longer questions), where to go
for lost money (bank, Action Fraud 0300 123 2040, Citizens Advice 0808 223 1133), complaints route, corrections,
privacy note. Help: 12 answers, each sourced (Citizens Advice, TrustMark, Companies House, Consumer Rights Act).
Accessibility: honest "We aim to meet WCAG 2.2 AA" with its known limits and a contact route.

## Positive recommendations, scored (impact x confidence / effort)
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | "Did this answer your question? Yes / No" under each Help answer | H2-018, H2-009, H2-068 | 3 | 2 | 1 | 6 |
| 2 | Say how fast we reply on Contact | H2-006, H2-023 | 4 | 3 | 1 | 12, needs Rais |
Built 1: on all 12 answers, stored anonymously as question 'help-useful' with the question's title as the note
(lib/visitor-feedback.ts), so the weekly summary shows which answers don't help. "No" thanks the visitor and points
to the contact page. Tested with the request replaced in the page (nothing saved).
Not built: 2, a reply-time promise only Rais can make and keep (for example "We reply within 1 working day").

## Checks
Types pass. Runner scripts at 7 sizes on /help (answers open) and /accessibility after the fixes: no fails. No
console errors.
