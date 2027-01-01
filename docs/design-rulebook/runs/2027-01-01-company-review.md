# Run: company check page review (1 January 2027)

Page: /check/01840419 (Wickes Building Supplies, the homepage's "See a real one"). 7.6 screens at 1440, 10.9 on a
phone. Rules: trust (R-), ethics (Q-), wording (P-), journeys (GJ-). Already right: verdict first, every finding with
source and date (GJ-053), "what this check can't tell you" (GJ-057), fitted questions, Citizens Advice payment
advice (Q-063), no urgency (Q-001). Side panel below the main column is by design (#322 reading column).

Found and tested in the browser (nothing saved), before/after shown at 1440 and phone:
6 LIVE BUG: watch email input 220px tall on every size (.side .watch-row is a column, so flex-basis 220px became
  height). Fix: .side .watch-row input { flex: 0 0 auto; }.
3 Invite line pre-ticked (lib/pages/check-result.ts: checkbox "checked"), adding a Hobwell sign-up link with
  utm_campaign to the homeowner's own message. Untick by default (Q-096, Q-017, GJ-055).
2 "Pays suppliers promptly" shows Fine up to 60 days (lib/check/scan.ts; signals.ts: prompt <= 30, slow > 60).
  Label -> "Pays suppliers within 60 days" (P-046, P-100).
1 Good-standing summary (lib/check/signals.ts:28) "...but it's a good sign of a business that does things
  properly" -> "...The record can't show the quality of its work, so ask for their insurance and get the price in
  writing." (Q-031, Q-065, P-046).
4 Before you pay order: questions, safest way to pay, watch, reminder, ask them to get checked, useful? (P-090).
5 Duplicate watch paragraph in "More about" removed (P-022).
Measured 1440: 6,882 -> 6,600px; before-you-pay 2,877 -> 2,680. Phone 10.9 -> 10.6 screens. No errors.
Rais: "Build all 6". BUILT on v0/company-review. Live vs built: all 6 present; 6,882 -> 6,576px at 1440, 9,181 -> 8,895 phone; no errors. Duplicate watch link kept on the old (rollback) page via companyExtrasHtml watchLink option.
