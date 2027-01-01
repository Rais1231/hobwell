# Run: walking the "check a quote" journey (1 January 2027)

Journey 2 of 5 from chapter 35. Walked on a phone (390px) as a homeowner with a builder's quote in hand (made-up
quotes only): quote checker → paste the quote → the findings → "Compare it with typical prices" → price check →
compare 2 quotes. Branch v0/journey-check-quote (stacked on #302). Video: check-quote-journey (about 23 seconds).

## What already works (chapter 36)
- Clear start: one purpose, three routes in plain words, "Both take seconds" (GJ-002, GJ-003).
- Honest privacy promise checked in code: photos and PDFs are read in the browser (pdf.js, Tesseract); nothing is
  sent (GJ-057). Comparing quotes does send the text, and says so.
- The result appears on screen at once ("2 to fix and 6 to ask about") with plain advice per finding and a message
  to send (GJ-037, GJ-054). The price check result lands at the top with a clear verdict. The comparison shows the
  lowest price, which leaves least unsaid, warnings in red, and a sole-trader note.

## Confusions found and fixed
1. **A broken promise about cash (CJ-074, CJ-093).** "Balance in cash on completion" wasn't flagged, though the
   homepage promises "we flag… a request for cash". The rule caught only "cash only / cash price / prefer cash".
   Now also "in/by/with cash", "cash on completion", "cash payment/deposit/balance", "cash in hand", and not when
   the quote says "no cash" (public/hobwell/quote-rules.js, shared by the checker and the comparison).
2. **A false top-level warning (CJ-043, CJ-045).** "Start date to be confirmed" raised "Fix first: Some of the price
   may change". "TBC / to be confirmed" no longer counts right after a date word; "Materials TBC" still does.
   15 phrasings tested.
3. **A wrong default and a dead end in the price handover (CJ-059, CJ-066; GJ-022, GJ-069).** The price carried
   over, but the job list showed "Leaking or dripping tap" preselected, so £8,400 could be judged as a tap repair;
   and a kitchen refit isn't one of the 56 priced jobs, with nothing saying so. Now: "Choose the job" first, a hint
   ("Typical prices for 56 common repairs and installs. Bigger jobs like kitchens, bathrooms or extensions vary too
   much: compare 2 or 3 quotes instead"), and an error if no job is chosen. Errors now show on their own field
   (lib/pages/quote-checker.ts).
4. **Comparison wording (CJ-066, CJ-071).** The summary named only the first warning ("a large deposit"); it now
   names all ("a large deposit, asks for cash"). "Choose the job above…" now reads "If the job is in the list
   above, choose it…" (public/hobwell/compare.js and the rollback copy quote-compare.js).

## Checks
Types pass; both scripts pass a syntax check; script versions updated so browsers load the new files. Price form:
empty submit shows both errors by their fields and focuses the job; from the quote, the price fills and the job
must be chosen; a real job works (£95 boiler service: fair). Runner scripts at 390 and 1440: no fails. No console
errors.

## Next journeys
3 Get checked quotes · 4 A trade joins · 5 A trade buys a support package.
