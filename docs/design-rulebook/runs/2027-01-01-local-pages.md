# Run: batch 5, town pages, trade hubs and trade-in-town pages (1 January 2027)

HANDOVER C2, batch 5 (homeowner local pages). Both lenses. Branch v0/local-pages-full-check, stacked on
v0/trades-full-check (#288).

## How it was checked
4 runner scripts at 7 sizes on /high-wycombe, /amersham, /plumbers, /plumbers/high-wycombe, /electricians/oxford:
no fails, no console errors. Then honesty of local pages (G-054, G-060): robots, canonical, counts and local
content on 4 pages.

## Problems
None found.
- "3 nearby plumbers" is "up to 3 nearby plumbers" (how many quotes), not a count: true.
- Amersham, /electricians/oxford, /gardeners/oxford are noindex: by design. A page goes on Google only once
  enough Hobwell-checked trades are listed there (INDEX_MIN_LISTED, isIndexable), so no thin town-swap pages;
  the rule was carried over unchanged at launch. Canonicals correct on all.
- Doorstep warnings and typical prices were already on the local pages.

## Positive recommendations, scored (impact x confidence / effort)
The gap: no local page used Hobwell's own local research, though the closures study covers the same towns.
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | High Wycombe, Marlow, Beaconsfield, Amersham link the south Bucks study | G-063, A-053, A-060, G-033 | 3 | 3 | 1 | 9 |
| 2 | Each town page shows its real figures for the period, linked to the study | G-054, G-063, A-053, A-055, R-008 | 4 | 3 | 2 | 6 |
Built both as "Hobwell research on <town>" in the town page's local section (lib/pages/local-pages.ts
researchPart): "In 2026, 136 building companies started in High Wycombe and 109 closed. 4 are in insolvency now.
A closed company isn't always one that failed." The wording follows the study's own period ("In 2026" while it
covers the full previous year, "In 2027 so far" after). South Bucks towns from AREA_TOWNS (lib/research/
local-trades.ts). The page waits at most 1.5s for the closures report; if it isn't ready it shows only the links
and the report keeps warming. Figures match /research/trade-closures.json exactly (High Wycombe 136/109/4,
Reading 171/139/16). Pages load in 0.04 to 0.12s.

## Checks
Types pass. Runner scripts at 7 sizes on /high-wycombe, /reading, /amersham after the change: no fails. No console
errors.
