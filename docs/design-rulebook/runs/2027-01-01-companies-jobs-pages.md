# Run: /check/companies and /jobs-waiting on the new design (1 January 2027)

HANDOVER part C, item 4 (the last two old-design pages on that list). Branch v0/companies-jobs-pages, stacked on
v0/research-pages (#280).
Code: lib/pages/companies-az.ts (new; app/check/companies/route.ts keeps all its data code and grouping),
lib/pages/jobs-waiting-page.ts (new; old lib/pages/jobs-waiting.ts kept for rollback), app/jobs-waiting/route.ts.

## Method (wording new)
1. Evidence, Google UK suggestions: "free leads for tradesmen", "how to get more plumbing jobs / work as a
   plumber". So /jobs-waiting leads with the real count and says plainly what it costs: seeing and quoting free,
   one fixed fee (from MATCH_FEE_BANDS) only when chosen. It doesn't call the jobs "free leads".
2. Words: chapters 11 and 12. Forms: chapter 7 (visible labels, hint above the field instead of a placeholder,
   an error per field that says what to do, cursor moved to the first error).
3. Facts checked in the code:
   - 14-day window for waiting jobs (lib/recruitment.ts WINDOW_DAYS); offered again daily and as soon as a business
     passes its checks (retryUnmatched from the daily job, lib/credential-review.ts and the profile route).
   - Job alerts: confirm by email first; at most once a day (lastSentAt); unsubscribe link in every alert
     (jobAlertEmail). The old page said "one click", but the link opens a confirm button first (on purpose, so mail
     scanners can't unsubscribe people), so it now says "a link to stop them".
   - Companies: active and trading 2+ years (local-companies.ts); "elsewhere" = at least 3 different people checked
     it in 30 days (demand.ts MIN_VISITORS, WINDOW_DAYS).

## Every feature kept
Companies: every indexed company as a plain link, by town then trade, with district and start year; jump links;
"elsewhere in the UK"; section ids #town-<slug> and #<slug>-<trade>; noindex and no-store when the list can't load;
same caching. Town names no longer double as links (the jump links use the same words); each town has its own
"Trades in <town>" link instead.
Jobs waiting: count in the heading, table by area and job with the oldest, empty state, join link, job alert form
posting the same data to /api/job-alerts with the same messages for 429 and 403.

## Checks
Types pass. Companies: 3,000 company links, 4 towns, 52 trade groups. Alert form tested with the request
intercepted (nothing real sent): empty fields show both errors and focus the email; valid details send
{email, service, districts} with districts tidied and de-duplicated, then "check your inbox". The jobs table state
tested on a temporary page with made-up counts (deleted before committing). Runner scripts at all 7 sizes: no fails
on /jobs-waiting (empty and with jobs). /check/companies: only flags raised by registered company names
("Think! Creations Ltd", "Just Tax…", names starting "The", apostrophes, US spellings), which must stay as
registered. No console errors.
