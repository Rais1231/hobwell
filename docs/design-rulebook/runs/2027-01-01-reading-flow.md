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

## Homepage scale (after #322)
Rais: homepage still feels about 10% zoomed in. Measured vs GOV.UK: body and H1 equal; section headings 39 vs 36px
(+8%), header 72 vs 62px (+16%), buttons 48 vs 43px (+12%), search box 68px, top band 703px = 78% of a 1440 x 900
screen. Tested live, then built (branch v0/home-scale): --step-h2 max 36px (TX-019, GOV.UK heading-l); header 64px at
every width (L-072); on non-touch screens from 1024px: 44px buttons and inputs, search box 56px (L-046 minimum kept;
touch screens keep 48px); homepage top band padding 96 -> 64px. Result at 1440 x 900: band 639px (70%), next section
heading visible at 735px. The rest of the band is the text column (3-line heading + form); changing that would be a
content change, not done. Note: headless browsers report pointer "none", so the rule targets "not coarse" rather than
"fine".

## Homepage text (after #323)
Rais: "font sizing unbalanced, too many sizes?" Measured: 5 sizes (48/36/24/19/16, GOV.UK's scale, fine as a set) but
5 per view on screen 1 and 4 on screen 4 (V-002), 7 size-and-weight styles, small-and-grey text stacked around the
headline (T-048, C-033, H-092), 12 bold lead-ins (CORRECTED: TX-091 covers long runs of bold, not short lead-ins;
this cut was a judgement Rais approved from the side-by-side, not a rule fail), a 24px card title under a 36px heading, 4 paragraphs at
42-43 cpl, FAQ questions styled as headings but not headings (Y-027), tightened small headings (TX-026). Passed:
contrast, heading order, sentence and paragraph length, link underlines, no caps or italics. Tested live side by side;
Rais: "build it" and "we should do these side-by-side comparisons for future edits".
Built (branch v0/home-text): photo caption and "Free for UK homeowners" label removed; on the homepage (main.home)
hints and notes at body size, notes in the text colour (light on dark bands), small links and the example tag normal
weight; example card title body size; bold removed from the facts list and "When you pay"; check descriptions full
column; the 4 questions are h3 headings in a div (was dl/dt); .h3 and .h4 normal letter spacing site-wide.
Live vs built at 1440: sizes screen 1 5 -> 3 read (+ card tag peeking), screen 4 4 -> 3, small grey chars 353 -> 30,
bold 12 -> 6; phones fine; other pages' hints unchanged.

## Homepage photo removed (after #324)
Searched free faceless photos (Commons weak; Openverse throttled; Unsplash/Pexels block bots, not bypassed), then
generated 3 hands-only options from a chapter 13 brief (best: C). Asked whether no photo would be better: by F-001 and
F-002 the photo was decoration (removing it loses nothing); F-077 says replace generated images. Rais: "just go with
no photo". Built (branch v0/home-no-photo): hero figure and the two home-kitchen-van images removed; text stays in the
two-thirds column. Live vs built: band 628 -> 574px at 1440 (77 -> 71%), 96 -> 89% at 1280 x 720; next heading
visible higher; no image download; phones identical. A real photo (his hands, phone, a real quote) can still come
back later.
