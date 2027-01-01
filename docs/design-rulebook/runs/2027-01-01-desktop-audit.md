# Run: fitting computers and browsers (1 January 2027)

Rais: phones fit well, computers don't look "smooth and seamless"; use the top sources for desktop, then tell him
the changes first. New chapter 37 (DK-001 to DK-100) from NNDISP (NN/g content dispersion study, 2023), NNMOB,
GOV.UK layout, USWDS grid, IBM Carbon 2x grid, Material 3 large windows, plus BRING/BUT/UTOPIA/WCAG.

## Measured (live, 11 pages, 1366x768, 1440x900, 1920x1080)
- Container 1,248px (1366-1440) and 1,560px (1920): wider than GOV.UK 1020 / USWDS 1024, and still growing.
- Most sections use 63% of the container (span-8, left-aligned): 432px (1440) to 540px (1920) empty on the right
  of forms, tools, guides and help.
- Section padding 128-192px each; company check 8.2 screens tall at 1440, trades 7.6, towns 7.3, quote 6.6.
- H1 47-61px (homepage 57-61); lines up to 78 characters at 1920 (limit 75).
- Accordions: help 12, trades 7, quote checker 7, company check 2.
- Already right: visible navigation, search box, no bottom dock on desktop, one-column forms.

## Proposed (shown to Rais, not built yet; score = impact x confidence / effort)
1 container 1,200 and stop growing (9) · 2 section spacing 64-96px (9) · 3 desktop type: H1 ~48px, fluid type levels
off at 1200, lines <= 75 (6) · 8 desktop check in the runner (6) · 4 use the right third with helpful side content
on quote checker, get quotes, check a builder, help (4.5) · 5 company check: verdict plus key facts in the first
screen (4.5) · 6 FAQ answers open in two columns from 1024px (3) · 7 lists 2-3 across (2).
Recommended order: 1, 2, 3, 8, then 4 and 5, then 6 and 7. Phones unchanged (all from 1024px up).

## Built (Rais: "build all of them in that order"), PR on branch v0/desktop-fit, stacked on #313
1-3 site-wide (home-new.css): --section 48px on laptops (96 between sections), short sections 32px; zoom 1.25 at
1800px removed (kept 1.5 at 2400+, L-044); every type step levels off at 1200px, H1 max 48px; main .h1 max 17.5em.
8 runner: docs/design-rulebook/runner/desktop.js (PASS/CHECK per DK rule). DK-029/092 corrected to the source:
GOV.UK keeps main content in two-thirds even with an empty third; only TALL sections (>500px) with 300px+ empty
space are flagged.
4 side columns, moved content only (no new words): quote checker (forward-by-WhatsApp/email beside the paste form;
"A good quote includes" beside the price form, moved out of the FAQ; compare quotes A/B/C side by side); check a
builder ("Or paste their website" in the top band's right third; sole-trader list in 2 columns); prices hub ("Where
the numbers come from" beside "Already got a quote?", #method kept). Left as GOV.UK allows: /business booking form
(paid checkout wording untouched) and short top bands.
5 company check: register key facts beside the verdict in the top band (moved from "More about"); "Watch this
company" + payment reminder in a side column of "Before you pay"; "Share it, or put it right" beside "More about".
6 FAQs: site.js opens 3+ question lists (and [data-faq] pages: help) on 1024px+, two columns; phones keep
tap-to-open; form disclosures stay closed.
7 lists: town trades 2 across, local companies 3 across, planning text beside its table; guides hub groups 2 across.
Also: the Gmail menu glyph (not in the font, showed as a box) now reads "the three dots".

## Results (local, same audit as before)
Container 1,248px at every width (was 1,560 at 1920). H1 47-48px (was up to 61). Longest line 62 characters (was 78).
Screens tall at 1440: company check 8.2 -> 6.4, quote checker 6.6 -> 4.8, check a builder 4.3 -> 3.4, prices 6.0 -> 5.2,
town 7.3 -> 6.1, trades 7.6 -> 7.2, home 5.4 -> 5.0; help 2.4 -> 3.8 (all 12 answers now visible, no clicks).
At 1920: company 8.6 -> 5.3, quote 6.8 -> 4.0, prices 6.2 -> 4.3, town 7.6 -> 5.1.
Phones (390, live vs new): same type sizes, no overflow, FAQs closed; quote checker and company check about half a
screen longer (content moved up into boxes, nothing added). Behaviour checked: website lookup, watch form, reminder,
FAQ open/close, no script errors.
Open: /business is still 7.2 screens at 1440 (support cards + paid form); a later pass could lay its support packages
and steps out more compactly.
