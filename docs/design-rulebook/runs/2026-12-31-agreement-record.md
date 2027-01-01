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

## Decided 1 Jan 2027: "paid" waits for "ready"
Rais: "do what those sources recommend". The agreement's own clause (STAGE_RULE: each stage is paid once the
business says it's ready and the customer agrees the work is done) and Citizens Advice / TrustMark (pay only for
work that's done) agree, so:
- Server: markStage (lib/agreements.ts) refuses a customer "paid" tick until that stage is marked ready
  ('not-ready'). This is the real rule; the page only reflects it.
- Page: "Mark as paid" shows only on ready stages; otherwise "You can mark it paid once the business says it's
  ready." A refused tick says "The business hasn't marked that stage ready yet."
- Existing agreements keep their history: a stage already marked paid stays paid.
Checked: types pass; the page with made-up data shows the button only on the ready stage. The server rule wasn't run
against the database (it's live; no test agreements); it's a one-line check before the write.
