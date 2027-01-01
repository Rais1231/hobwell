# Run: journeys 1 to 3 on a computer (1 January 2027)

The computer pass owed from the phone walks (Rais: walk on phone AND computer). 1440x900, key screens also at
1840x1073 (his screen). Sending, sign-up and saving were blocked; made-up data only. Branch v0/journeys-desktop
(stacked on #309).

## 1 Check a builder
Works: suggestions while typing, the honest match wording, the company check (verdict, one main next step),
no-match wording, the phone answer with the sole-trader link.
- Checked and kept: after searching, the page scrolls the results heading to the top, hiding the search box. I
  measured first: without it, the heading sits at the bottom edge and no result is visible on a computer either
  (775 of 900; 968 of 1073), and the heading repeats the search. Not a problem.
- Fixed: the results list's top line ran wider (792px) than its rows (576px, the 36rem rule), so edges didn't line
  up (chapter 3). .result-list now max 36rem (site.css v81).

## 2 Check a quote
Works: the result comes into view with the quote still above it; cash flagged; the price handover fills £8,400 and
asks for the job; the comparison.
- Fixed: the comparison wrote "Good: vat is mentioned clearly" (whole titles lower-cased; job names too, giving
  "ev charger", "upvc"). Now only the first letter, never an acronym (public/hobwell/compare.js and the rollback
  copy quote-compare.js).

## 3 Get checked quotes
Works: first visit at step 1, the editor, the example marked and unsendable.
- Fixed (the important one, CJ-036): a new job opened with "Type of work: Plumbing" and "Within a week" already
  chosen, the example's values. Someone describing an electrical job could leave Plumbing and the job would go to
  the wrong trades. Now a first visit starts with "Choose the type of work" (unless the link chose a trade,
  ?service=) and "To be discussed"; saving without a type shows an error beside it and focuses it.
- Fixed (Y-073): after writing their job on the page, the "Start from a common job" buttons still sat above it, so
  their own job was below the screen and one tap away from being replaced. They now shrink to one "Not quite right?"
  list once the job is saved, as they already did for people arriving with a job.

## Checks
Types pass; scripts parse; versions updated. Runner at 1440 on /brief, /check results and the quote checker: no
contrast fails, no small targets, no overflow; no console errors. Test-click misses on wrapped links were checked
with a direct click and hit-testing (both lines hit the link): not bugs.
