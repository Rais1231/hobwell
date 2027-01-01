# Run: the research pages on the new design (1 January 2027)

HANDOVER part C, item 4 ("research (4)"). Branch v0/research-pages, stacked on v0/open-page (#279).
There are 5, not 4: the hub, 3 live studies (trade closures, new company survival, High Wycombe trades) and the
home repair prices study, which publishes itself once there's enough quote data (404 for the public until then,
a labelled preview for staff). All 5 rebuilt.
Code: lib/pages/research-pages.ts (new), the 5 page routes in app/research/ now import it.
Rollback: point those imports back at '@/lib/pages/research' (kept). Data code unchanged (lib/research/*), and the
CSV, JSON and share-image routes are untouched.

## Method (wording new; facts and figures come from the live reports, as before)
1. Evidence, Google UK suggestions: "construction companies gone bust 2026", "how many construction companies have
   gone bust", "how many new businesses fail in the first year / 2 / 5 years", "construction companies in High
   Wycombe". Headings use those words:
   "Building companies closed in 2026", "How many building start-ups close within 2 years" (the lead answers:
   "1 in 3."), "Building companies in High Wycombe and south Bucks", "What home repairs cost on Hobwell".
2. Honesty kept: every page says "closed isn't the same as gone bust" (dissolved vs insolvency), and the
   longest-trading list still says it isn't a recommendation.
3. Structure: hero, key figures, summary, tables (town, trade), this week, longest-trading, how we counted, use
   this data. Shared page shell; tables use the site's data-table; bars are plain HTML.
4. Words: chapters 11 and 12 (numerals, short sentences, reading age about 9).

## Fixed on the way
- The survival study said "since the start of 2023" as fixed text; it now reads the real start date
  (COHORT_FROM, now exported from lib/research/survival.ts), on the study and the hub.
- The prices study linked to /quote-check (an old redirect); now /tools/quote-analyser#price-check.
- The "figures unavailable" page always said "Trade closures", even on the other 2 studies; it now names each.

## Every feature kept
Key figures, summaries (ties named together), town and trade tables with bars, this week's new companies (20, then
"and N more"), longest-trading list, how we counted, CSV and JSON downloads, the press credit and email (with its
subject line), Dataset markup for Google (3 pages), survival share image, the unavailable page (503), the prices
staff preview and 404 until ready, noindex on unpublished prices.

## Checks
Types pass. All 5 pages, 4 downloads and the share image return as before. Runner scripts at all 7 sizes on the
4 live pages, and on the prices page in both states (staff preview and published), tested on a temporary page with
made-up figures (deleted before committing): no fails, no console errors.
