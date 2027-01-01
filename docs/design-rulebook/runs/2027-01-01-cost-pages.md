# Run: the job price pages rebuilt on the new design (1 January 2027)

HANDOVER C item 5 (found in batch 6 of the full check): /cost and all 56 /cost/<job> pages were still old design.
Branch v0/cost-pages, stacked on v0/rebuilt-pages-full-check (#293).
Code: lib/pages/cost-pages.ts (new), app/cost/route.ts and app/cost/[slug]/route.ts now use it. Rollback: the old
lib/pages/cost.ts is kept. Data unchanged: public/hobwell/quote-jobs.js, lib/cost-details.ts, lib/price-index.ts.
Pages stay noindex (X-Robots-Tag in next.config.mjs), one page per job, never per area.

## Method
1. Every feature of the old pages listed first (below) and kept.
2. Evidence, Google UK suggestions: "how much does a boiler service cost (uk / london / on average / with british
   gas)", "how much to fix a dripping tap uk", "how much does a new consumer unit cost (uk / to install)". So each
   page opens with the answer (the typical range), with London and emergency prices beside it, and every section
   heading is the visitor's question. Those visible questions and answers are also the FAQ data, instead of a
   separate FAQ block that repeated the sections (I-058).
3. Words: chapters 11 and 12. Facts only from the existing data and its sources; London (x1.2) and emergency
   (x1.5) factors and the nearest-£5 rounding match lib/quote-check.ts, so the page, the slider and the full price
   check always show the same figures.

## Every feature kept
Job pages: range with its source link; real prices from Hobwell users when there are enough; "Get 3 checked
quotes" with the job pre-filled (starter brief or service); checked trades near you (trade hubs); forward the quote
on WhatsApp; the price slider with London and emergency, now opening the quote checker's price check directly
(/tools/quote-analyser#price-result, was the /quote-check redirect); what's included, time, paperwork, what pushes
the price up, DIY; questions to ask (the price check's own); check the company; London and emergency prices;
finding a trade you can trust; up to 6 other jobs in the same trade; all job costs; FAQ data.
Index: every job grouped by trade with its range; the live job filter with count and "no match" help (link to the
brief); the quick price check (job + price), now straight to the quote checker; "Where the numbers come from"
(now #method, linked from every job page; the old link went to /how-we-check#prices, which redirects to /about
where no such section exists); the example price check, now a sentence in the quick check section.
Not carried over: the trade photos (presentation only; the new design's inner pages use none).

## Problems found and fixed while building (runner scripts, 7 sizes)
Pages wider than the phone (a non-wrapping 8-word button): "Get 3 checked quotes"; "How do I find a electrician"
(grammar, 9 to 11 words): "Who should do the work?"; titles up to 83 characters: drop "typically", then the
range, over 65; "Or forward…" weak start; the slider took the text-box styling; the filter box wasn't a styled
field; a 76-character line; 2 text sizes too close (the range now shares the heading's size); "?" markers on the
price factors (question style) replaced by plain bullets (new .bullets style); London figures rounded like the
price check (£115, was £114).

## Positive recommendations, scored (impact x confidence / effort)
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | Answer first, London and emergency beside it (the searched variants) | G-010, G-015, I-008, W-053 | 5 | 3 | 1 | 15 |
| 2 | Question headings that are also the FAQ data | W-054, G-027, I-058 | 3 | 3 | 1 | 9 |
| 3 | "How to check a builder" guide next to "Who should do the work?" | G-072, A-052 | 3 | 3 | 1 | 9 |
All built.

## Checks
Types pass. All 56 job pages and /cost return 200 on the new design, every job has its details, an unknown job
redirects to /cost, noindex kept. Slider tested (above range, London), the full check opens with job, price and
London set, the filter ("boiler": 4 jobs; nonsense: "no match"). Runner scripts at 7 sizes on /cost and 3 jobs:
no fails; no console errors. Accessibility statement now names only the privacy page as not yet redesigned.
