# Run: walking the "check a builder" journey (1 January 2027)

Journey 1 of 5 from chapter 35. Walked on a phone (390px) as a first-time homeowner (CJ-008, CJ-010), the common path
and the unusual ones (CJ-079): homepage → search by name → results → a company's check; a name with no real match;
a company number typed directly; a closed company; a mobile number (the sole-trader route). Branch
v0/journey-check-builder (stacked on #301). Video: check-builder-journey (about 23 seconds).

## What already works (chapter 36)
- Start: one purpose, one box, one button, no account (GJ-002, GJ-006, GJ-014). Suggestions while typing show
  status, age and area, and the sole-trader case (GJ-035).
- A company number goes straight to its check (GJ-016). A closed company (00229606) shows "Serious warning signs".
- The company check: plain verdict and what it means, date, source, honest limits, one clear next step, questions to
  send, watch, calendar reminder, "was this useful" (GJ-043, GJ-045, GJ-051, GJ-053, GJ-054, GJ-057, GJ-070).

## Confusions found and fixed (lib/pages/check-search.ts)
1. **Nothing seemed to happen after searching (CJ-046, CJ-049; GJ-037).** On a phone the first screen after
   pressing "Check this builder" looked identical (same heading, box and button); the 8 results were below the
   fold. Likely result: pressing again (a rage click, CJ-016). Fix: after results load, the results heading
   scrolls to the top and takes focus (smooth unless reduced motion is set).
2. **The wrong company could be checked (CJ-093, the highest risk).** Companies House search is fuzzy: a nonsense
   name returned "8 companies found… choose one to see its check" (Going Nowhere Ltd, Edge Of Nowhere Ltd…).
   Fix: results whose names contain every word typed come first; when none do: "No company called “…” on the
   register. These are the nearest names: only choose one if it matches your quote or invoice exactly", with a
   link for sole traders. With matches: "Choose the one whose name and number match your quote or invoice"
   (GJ-055: encourage safe behaviour).
3. **A dead end for sole traders (CJ-079, GJ-069).** A mobile number not on Hobwell ended with "Ask them for their
   company name or number", which a sole trader doesn't have. Fix: "Sole traders don't have a company number: see
   what to check instead", linking to the page's existing "Not a limited company?" section (VAT, Gas Safe,
   electrical register, TrustMark).
Caught while testing: the new matching code lost its backslashes inside the page's script text (the same trap as
the calendar date check); fixed by escaping, confirmed in the served script.

## Checks
Types pass. Matching tested: "smith building" matches Smith Building Contractors, not Going Nowhere; "Smith & Co
Builders Ltd" matches "SMITH AND CO BUILDERS LIMITED". Runner scripts at 390 and 1440 with results showing: no
fails. No console errors. The sole-trader link jumps to its section (checked directly; in the video the automated
tap landed between the link's two lines, a test artefact).

## Next journeys
2 Check a quote · 3 Get checked quotes · 4 A trade joins · 5 A trade buys a support package.
Still best: watch 5 real homeowners do this journey (CJ-005).
