# Run: batch 9, the pages rebuilt on 1 January 2027

HANDOVER C2, batch 9 (the last check batch): /rules, /open, /research, /check/companies, /brief. The tools and
/jobs-waiting, also rebuilt today, were checked in batches 3 and 4; the research studies in their rebuild run.
Both lenses. Branch v0/rebuilt-pages-full-check, stacked on v0/account-pages-full-check (#292).

## How it was checked
4 runner scripts at 7 sizes on all 5 pages: no fails, no console errors. /check/companies shows only the flags
from registered company names ("Think! Creations Ltd", "Just Tax…", names starting "The"), recorded before.
Facts on /rules and /open were checked in the code when they were rebuilt this morning.
/brief smoke test (its script was carried over unchanged at the rebuild), every request captured: choosing
"Repair a dripping tap" fills the job; "Create account and send" with details missing stops with "Tick the 3 quick
checks before you send.", focus on the first tick box, nothing sent.

## Problems found and fixed
None beyond the upgrade below.

## Positive recommendations, scored (impact x confidence / effort)
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | "Updated <date>" on /rules and /open, where people rely on rules and fees being current | G-008, R-008, W-046 | 3 | 3 | 1 | 9 |
Built: "Updated 1 January 2027" under each heading. Update the date whenever the rules or fees change.
Not built: a public changelog (A-099; on the parked list for the 2-week review).

## Checks
Types pass. Runner scripts at 7 sizes on /rules and /open after the change: no fails.

## The full check (C2) is complete
Batches 1 to 9: homepage, check pages, tools, For trades, local pages, about/contact/help/accessibility, guides,
sign-in and account, and the pages rebuilt today (runs/2027-01-01-*.md). Left: the /cost price pages rebuild
(HANDOVER C item 5), then /privacy once Rais answers its legal points.
