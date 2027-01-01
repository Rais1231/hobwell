# Run: reading flow (1 January 2027)

Rais: "some body text is still a lot bigger; too many competing things; GOV.UK flows much better"; then "use the
3,000 rules, not just GOV.UK". 276 flow rules across 30 chapters (grep: column, focal, hierarchy, scan, group, box,
attention, competing, two-thirds, ...). Consensus: one purpose and one focal point per screen (I-004, E-007, L-055,
V-008, GJ-006), header never competes (HF-006), reading content in one two-thirds column with related help after it
(L-008, L-063, DK-027, DK-028, DK-032), group by space not boxes (DK-059, L-084, L-032), side by side only for short
collections (DK-061, DK-062, DK-064). Conflict found: DK-029 (mine) told pages to fill the empty third side by side.

Measured live at 1440 (11 pages): header button competed on 8; 4-5 text sizes on every first screen (24px .lead on
16 pages); reading side-by-side rows up to 13 (help, quote checker); up to 9 boxes (trades). Tested all 5 fixes live
in the browser (flow-test artifact); Rais: "build all 5".

Built (branch v0/reading-column):
1 Header "Check a builder" button hidden when the page's first section has its own search (homepage, check a builder).
2 .lead at body size and text colour (dark bands: on-dark), no separate intro size.
3 Outside the top bands, span-* columns sit in the two-thirds column (1 / span 8); side panels follow underneath;
  Q&A lists (.faq-open, .help-groups, .qa, .split-2) one column; collections (.cols-2/3, checks, support cards, facts,
  answer badges, footer), span-12 rows, town photo panel and the compare form keep their layout.
4 Information boxes (.card/.offer without a form) unboxed; forms, results, example result and the trade dashboard keep
  theirs.
5 DK-029 corrected in chapter 37.
Results at 1440 (local): side-by-side reading rows help 13 -> 0, quote checker 13 -> 1, trades 4 -> 2, check a builder
9 -> 7 (rest are badges and facts, collections); text.js clean on 5 of 6 pages (homepage two paragraphs at 42-43 cpl);
phones no overflow. Pages 0.1 to 1.1 screens longer. Company check not changed much (dark band keeps key facts beside
the verdict): next desktop-review batch.
