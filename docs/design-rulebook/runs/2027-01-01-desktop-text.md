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
