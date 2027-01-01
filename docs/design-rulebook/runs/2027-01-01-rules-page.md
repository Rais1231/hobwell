# Run: /rules ("How Hobwell works") rebuilt from the sources (1 January 2027)

HANDOVER part C, item 4. Branch v0/rules-page, stacked on v0/quote-compare-back (#277).
Code: lib/pages/rules-page.ts, app/draft/rules/route.ts, next.config.mjs ('/rules' -> '/draft/rules').
Rollback: point '/rules' back at '/hobwell/rules.html' (kept).

## Method (nothing carried over from the old page's wording)
1. Evidence, Google UK suggestions (1 Jan 2027): "how does checkatrade work for customers / for tradesmen",
   "how does checkatrade guarantee work", "how does mybuilder shortlist fee work", "is checkatrade reliable / legit
   / safe". So people ask: how it works for each side, what it costs, whether it's safe, what if it goes wrong.
2. Structure, chapter 28 policy page: question-led section headings, contents links at the top, one column,
   "who we are" in a side card (chapter 30 trust). Title and H1 now "How Hobwell works" (what the footer link says).
3. Words, chapters 11 and 12: numerals, short sentences, no "please".
4. Facts: every one checked in the code, or linked to an official source:
   - Matching (lib/matching.ts): MAX_MATCHES 3; least jobs in 14 days first, ties at random; phone, card, not
     paused; named business alone for 2 days (DIRECT_FIRST_REFUSAL_MS); unmatched jobs retried daily for 14 days
     (retryUnmatched; the old page said "try again" with no limit); follow-up 3 days after choosing.
   - Fees (lib/match-fees.ts, shown from MATCH_FEE_BANDS): £9 / £25 / £49 / £95; refund window 7 to 30 days unless
     the customer said they're in touch (customerInTouchAt).
   - Checks (lib/credentials.ts): ID, insurance, Gas Safe, electrical scheme, F-Gas, OFTEC, HETAS, waste carrier,
     TrustMark, MCS, accountancy body. Daily company re-check: checkCompanies in the 9am cron.
   - Blind quotes: blindKey per job (stable shuffle); redactContacts.
   - Sign-off (lib/signoffs.ts): 2 questions, published only with a yes and without names, emails, addresses.
   - Bank details (lib/bank-check.ts): checked against a bank letter; full account number never stored.
   - Right to reply: statement shown beside the check (lib/check/public-report.ts statement).
   - Citizens Advice consumer helpline 0808 223 1133; National Gas Emergency 0800 111 999.
5. Changed because the code didn't back it:
   - "A business's private note about you is shown to you if you ask": no page shows it. Now: "you can ask to see
     what we hold about you, as the law allows", linked to the ICO's right of access page (UK GDPR makes it true).
   - "Our own check says Ask questions first": live data that will change; dropped. The card links to our own
     check and our Companies House record instead.

## Every feature kept
All 9 parts (who we are, the standard, checks, matching, blind quotes, fees, sign-off and put right, right to
reply, disputes); the section anchors other pages link to (#standard x6, #matching x2, #checks-title x3, plus
#checks, #blind, #fees, #put-right, #reply, #disputes); right-to-reply email with its pre-filled subject; Citizens
Advice and gas emergency numbers; links to our company check, Companies House, privacy and In the open.

## Checks
Types pass. /rules 200, /draft/rules redirects to /rules, canonical https://hobwell.co.uk/rules, every anchor present.
Runner scripts at all 7 sizes: no fails (fixed on the way: a weak first word, 2 email links with the same text,
the contents label as a heading, 2 small tap targets). No console errors.
