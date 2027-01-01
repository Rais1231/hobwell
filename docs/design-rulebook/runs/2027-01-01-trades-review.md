# Run: For trades page (/business) review (1 January 2027)

Read as a tradesperson deciding whether to join, at 1440 and 390, requests blocked. Every promise checked in code.

True (keep): fee bands 9/25/49/95 and the £1,200 -> £25 example (lib/match-fees.ts); no-contact refund reported
7 to 30 days after being chosen unless the homeowner said they're in touch (lib/matching.ts NO_REPLY_*); least busy
first, ties at random (qualifiedTrades); named requests 2 days first refusal; staff credential review
(lib/credential-review.ts); expired registrations stop counting (credentialState); Google listing promise
(lib/google-promise.ts).

Proposed, tested in the browser, highlighted before/after:
1 "20 of 20 places left" announces nobody joined; show the count only once a place is taken (R-024, R-029, Q-001)
2 Questions trades ask above business support (P-090, Q-050, R-009): 1440 questions 5,003 -> 2,766px
3 "Repeat work from customers you've already won" -> "...you book directly..." (no repeat check in fee code) (P-046)
4 Paid notice "in touch on WhatsApp within one working day" -> matches the email (reply with WhatsApp number; we
  confirm within one working day) (lib/support-orders.ts) (P-100, N-062)
5 "can't be edited by anyone" -> "You can't edit the facts on it" (P-046)
6 Top line clearer (P-045)  7 New FAQ "How many jobs will I get?" facts only + /jobs-waiting link (GJ-003, K-011)
8 3 joining steps in one row on laptops (V-052)  9 YOUR CALL booking form opens when a package is chosen (Q-050)
OPEN QUESTION for Rais: do the match fees include VAT? Nothing in code or page says (R-012).
Measured: 1440 6,715 -> 5,991px; phone 8,150 -> 7,597px. No errors. Rais: "Build all 9". BUILT (lib/pages/trades-page.ts, site.css v103 .checks--three). Live vs built checked; booking form open/paid/cancelled paths tested. VAT question still open.

VAT (1 Jan, Rais: add the line): business prices are usually read as excluding VAT; the card is charged exactly the
table amount and no Hobwell VAT number exists in code, so under the fee table: "That’s the full amount you pay:
nothing is added on top." Whether Hobwell must register for VAT is for his accountant. Branch v0/fees-full-amount.
