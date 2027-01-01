# Run: fitting text on laptops and desktops (1 January 2027)

Rais, after #314 went live: "are you sure you followed the rules for fitting text for desktops and laptops, it doesn't
look finished"; asked for top sources and 100 rules first. New chapter 38 (TX-001 to TX-100) from GOV.UK type scale,
USWDS typography, Butterick (point size, line length, headings, centred text), Bringhurst, Material 3, IBM Carbon,
Laura Franz (Smashing), Baymard line-length testing, Chrome text-wrap, Utopia, NN/g dispersion, WCAG 1.4.4/1.4.8/1.4.12.
Checker: docs/design-rulebook/runner/text.js.

## Measured on the live site (11 pages x 1366, 1440, 1920)
Sizes PASS: body 20px (GOV 19), lead 25 (GOV 24), H1 47-48 (GOV 48), H2 39 (GOV 36), small 16.
Problems (same at all three widths, so it is layout, not scaling):
- TX-040: 33 paragraphs under 30 characters per line on 8 pages: homepage "4 checks" columns (24-26 cpl), /check
  answer list (20-23), company side panel (28), the new side panels.
- TX-034: side panels with running text at 32-39 cpl (quote checker "forward it", /business support card, homepage
  figures). Cause: #314 put paragraphs into span-4 (384px) side columns. My own miss.
- TX-049: one-word last lines on 4 pages (mostly the narrow columns).
- TX-053/054: values split across lines: "31 December 2027" (company key facts), "2 years", "2 months".
- TX-041: 3 section headings over 35 characters on one line at 39px.
- TX-056/057: "Add the PDF" button wraps; "Print the 4 checks" and "Directors on Companies House" over 2 lines.
- TX-071/079: helper text line height 1.4 (small text needs 1.5).
- TX-074: "The ten things a check reads": same space above and below its heading.

## Proposed (shown to Rais, not built yet)
1 Side columns that hold sentences become 7/5 (main 7 columns, side 5) so both sides read at 45+ characters;
  label/fact panels stay narrow. 2 Homepage 4 checks and /check answer list: 2 x 2 on laptops instead of 4 thin
  columns (signature element: ask). 3 Keep dates, money, phone numbers and "2 years" on one line (non-breaking
  spaces). 4 Long section headings wrap into 2 balanced lines (max about 18em). 5 Small fixes: helper text line
  height 1.5, button labels never wrap, heading spacing, facts panel link. Then re-run text.js at 3 widths.

## Built (Rais: "build all of them, 2x2 is fine"), branch v0/text-fit, stacked on #315
1 Rows with a thin side panel are 7 + 5 columns on laptops (town photo panel excepted); homepage example and facts 6 + 6.
2 Homepage 4 checks 2 x 2 on laptops; "Helping a parent or friend?" and "When you pay" side by side under them (they
  had been squeezed into one 80px grid column); /check answer list 2 x 2 with the badge above its text.
3 public/hobwell/keep-together.js (shell + homepage): non-breaking spaces inside dates, "£x to £y", "2 years",
  phone numbers (+44 too), postcodes, "Company 12345678", "1 in 7"; word joiner in "30-minute", "90-day".
4 Section headings max 18em (balanced 2 lines); 5 .small/.hint line height 1.5, buttons never wrap on laptops,
  headings inside groups get more space above than below, fact values balanced, help page groups not split twice.
Checker fixes: ignore 1px screen-reader text, and items that put a note on its own line.

## Results (text.js, 11 pages, same at 1366/1440/1920; live before > branch)
Narrow under 30 cpl 33 > 2 (both /business card descriptions: short card text, allowed by TX-038/039).
Short running lines 6 > 3 (cards and a 44-cpl panel). Values split 3 > 0. Long headings 3 > 0. One-word last lines
5 > 2. Long link/button labels 2 > 0. Tight small text 2 > 0. Heading spacing 1 > 0. "Add the PDF" flag is a false
alarm (one line, 48px button). Phones: same sizes, no overflow, FAQs closed, no script errors.

## Body size decision (1 Jan 2027, after #316)
Rais compared Hobwell with GOV.UK by eye. My first comparisons were wrong: copying GOV.UK paragraphs out of their page
dropped them to 16px, so Hobwell looked too big. Corrected 1:1 comparison (same words, 1840 wide, GOV.UK's real 19px):
Rais chose "19px and tighter line spacing, looks cleaner". Branch v0/body-19: body 18 -> 19px (was 20) at 1200px+,
lead 24px (was 25), line height 1.32 body / 1.25 lead from 1024px (GOV.UK 25px on 19px, 30px on 24px). Phones
unchanged (18px, 1.5). TX-071 updated (AA met; 1.5 is WCAG AAA). Checked 1840 wide 19/25, lead 24/30; 390 wide
unchanged; no overflow. Wider text.js re-run not finished (browser tool failing at the time).
