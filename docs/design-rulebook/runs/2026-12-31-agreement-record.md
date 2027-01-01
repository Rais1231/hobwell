# Run: the private agreement record page /a/<id> on the new design (31 December 2026)

Open item from the tool pages run. Branch v0/tool-pages (PR #275).
Code: lib/pages/agreement-record.ts (the page), app/a/[id]/route.ts (uses it; rollback line in the file).
Old version (agreementRecordBody in lib/pages/micro-tools.ts) kept for rollback.

## Method
Behaviour kept exactly: confirming with an emailed link (/api/agreements/verify), asking for a link
(/api/agreements/confirm, with its 5 error messages), payment stage ticks and asking for a stage link
(/api/agreements/stage), print. Still private: no-store, noindex, no referrer (route headers unchanged), never shows
email addresses. The agreement's clauses come from the same code that builds the printed and logged copy
(agreementDocHtml, now with a 'new' look that only changes class names), so every copy says the same thing.
Order (chapter 30, three tiers): who has confirmed (status colours), what you can do now (one main button), the
payment stages, then the agreement itself. Words new (chapter 11); errors say what to do.
One visible change in the new look: stage lines inside the Payment clause no longer start "1.", "2." (the runner read
them as sentences; the stages are still listed in order). Same change in the tool page's live preview.

## Checks
Types pass. Tested with a temporary page of made-up data (deleted before committing; nothing real read or written):
nobody confirmed (ask box with role choice, email error and focus, mocked success), confirm link (confirm box, the
other side shown as "Email sent"), both confirmed (stage link form), customer ticking a stage (mocked POST sent).
A wrong /a/ address still gives the 404 page. Runner scripts at all 7 sizes in 3 states, and the agreement tool:
no fails, no console errors.

## For Rais
The customer can mark a stage paid before the business marks it ready. The old page allowed this too, so it's
unchanged. Say if it should wait for "ready" first.
