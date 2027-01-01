# Run: get quotes page (/brief) review, flow, journey and trust (1 January 2027)

Walked as a first-time homeowner at 1440 and 390, every /api/ request blocked (nothing sent). Stages: first visit,
job editor, check and send. Rule IDs quoted word for word from the chapters (07, 09, 11, 23, 35, 36 and others).

Checked in code, true (keep): media deleted after 120 days (lib/job-media.ts RETENTION_DAYS, daily clean-up) and
only matched professionals see it; nothing sent until Send; only the chosen professional gets number and address;
the example brief can't be sent; postcode asked before the account.

Proposed (tested in the browser, highlighted before/after; Impact / Sure / Effort):
 1 BUG main "Describe your job" button looks disabled on white: .result-actions .btn-main (dark-band style) applies
   on light sections. Scope it to .dark. (V-045, GJ-006) H/H/L
 2 "If nobody suitable is free, you'll hear within 3 working days" is not what the code does: unmatched is told on
   screen at once (brief.js submitted-unmatched) and retried daily for 14 days (lib/matching.ts retryUnmatched, run
   by app/api/cron/follow-ups and on trade verification). -> "you'll see that as soon as you send, and we keep
   looking for 2 weeks." (P-046, P-100, CJ-074) H/H/L
 3 Fee line "It's never added to your price": no trade rule backs it; sentence hard to follow (brief.js renderFee).
   -> "For a job like this (£a to £b in our price guide), the professional you choose pays Hobwell a fixed £n fee.
   Hobwell never charges you, and takes no share of the job." (P-044, GJ-013) H/H/L
 4 "Anything stopping you?" poll pops at 60 s after load regardless of activity (brief.js setTimeout 60_000).
   -> only after 60 s idle, never while the editor is open. (A-065, CJ-048, Q-008) H/H/M
 5 "How it works" hidden on first visit (brief.js next-steps hidden when empty) -> show it. (GJ-002, GJ-003, CJ-069)
 6 Missing postcode at Send re-opens the 9-field editor -> ask for it in the Send step. (F-008, CJ-071)
 7 Chips stay above the brief after choosing one (phone: brief 1,302px down) -> one link. (Q-050, CJ-071)
 8 YOUR CALL business-support opt-in at Send -> link on the confirmation. (R-009, CJ-054)
 9 YOUR CALL 3 blocking ticks -> one non-blocking "Before you send" line. (F-008, CJ-071)
10 YOUR CALL 2 after-the-job promises (Home Work Pack, bank check) -> confirmation's what happens next. (Q-050, N-062)
11 Duplicate first heading (M-043, H-089). 12 Self Assessment chip -> More jobs list (CJ-032). 13 "Brief 001"
   removed (CJ-043, I-020). 14 "Still to be agreed (optional)" (F-009, M-024). 15 Title "Check your brief, then
   send it" (CJ-046, W-041).
Measured: check and send 5,671 -> 4,987px at 1440, 7,040 -> 6,132 phone; first visit +529px (How it works).
No script errors. Rais: "Build all 15". BUILT (lib/pages/brief-page.ts, public/hobwell/brief.js, site.css v102). Tested with requests blocked at 1440 and 390: postcode in Send step, poll timing via a moved clock, chips shrink, confirmation items; dark-band buttons elsewhere unchanged; check and send 5,671 -> 5,016px at 1440.
