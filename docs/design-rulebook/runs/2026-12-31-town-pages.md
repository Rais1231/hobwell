# Run: town, trade hub and trade-in-place pages on the new design (31 December 2026)

HANDOVER part C, item 2. Method: runs/2026-12-31-help-rebuild.md. Rais chose (31 Dec): the rules decide the top of the page;
rewrite the local guides from sources; all of it in one template.
Code: lib/pages/local-pages.ts (townPage, tradeHubPage, tradePlacePage), lib/local-guides.ts, lib/town-routes.ts.
Rollback: point lib/town-routes.ts back at lib/pages/town.ts (still in place, also used by other old pages).

## What comes first (Rais: "do what the rules say")
| Candidate | Y-036 both tools | G-012 / L2-056 match intent | L2-004 query in headline | I-041 one main action | Score |
| --- | --- | --- | --- | --- | --- |
| Job form first, builder check as the next section | yes | yes ("plumbers in Reading" = hire) | yes | yes | 4/4 |
| Builder check first, job form lower | yes | no (that's "check a builder" intent, G-012) | partly | yes | 2/4 |
| Both side by side at the top | yes | partly | yes | no (two main actions) | 2/4 |
Built: job form first. The builder check is the dark band straight after it on every page.

## Index rule: unchanged
Town hub: `noindex` until INDEX_MIN_LISTED (2) listed businesses cover its districts. Trade-in-place: counties always,
towns and cities once 2 are listed, guide pages always. Same `<meta name="robots" content="noindex">` as before
(not nofollow). Checked: /high-wycombe and /amersham noindex; /plumbers, /plumbers/high-wycombe, /electricians/marlow
(guides), /plumbers/buckinghamshire (county) indexed; /gardeners/reading, /heating-engineers/manchester noindex.
Redirects unchanged: /plumbers/READING 308, /plumbers/nowhere 307. Sitemap logic untouched.

## Every old feature kept
Job form (same /brief hand-off: session keys, 10-character and postcode checks, "Use an example", place named only
when the postcode is inside it); common jobs (/brief?start=); what Hobwell checks; Building Regulations checker link;
price table with /cost links, region note, Hobwell's own quote range, ONS trend (not gardeners); quote checker link;
local guide; urgent help (3 trades); listed businesses (/r/<id>, ordered by jobs that went ahead); homeowners waiting;
local job counts by district; registered companies (curated towns, Hobwell-checked first, claim link); questions +
FAQPage markup; Service + BreadcrumbList markup; share images; areas covered / county towns / other trades / nearby;
join band + job alerts. Town hubs: also local companies with counts per trade, doorstep warnings or report link,
planning approved (90 days), areas covered, nearby towns.
Changed, flagged: "Already got a quote?" was an inline job + price form. Since launch it lands on the new quote checker,
which doesn't read the job or price, so it is now a plain link. Restoring the pre-fill is upgrade 2.
Dropped as decoration (Y-032): the old trade and street photos. Y-038 wants a real local photo (upgrade 1).

## Words: all new (no lib/towns.ts intros, no old FAQs, no old guide text)
Evidence, Google UK suggestions 31 Dec: "plumbers high wycombe prices", "emergency plumber high wycombe", "boiler
service / repair / replacement high wycombe", "oil boiler service high wycombe", "high wycombe water hardness",
"high wycombe water supplier", "who is responsible for water pipes in garden", "eicr landlord how often",
"do i need building regs for…", "how to check a gas safe engineer", "handyman high wycombe prices".
Guides (10 pages, same keys): one generator per trade, town name and postcode districts filled in, each section linked
to its source: GOV.UK building regulations approval and competent person schemes (MHCLG, updated 17 Sep 2026),
Buckinghamshire Council building control, GOV.UK electrical safety standards for landlords (updated 30 Nov 2026),
electrical competent person register, Ofwat responsibility for pipes, Affinity Water and Thames Water quality by
postcode, WaterSafe, Gas Safe Register, HSE landlords' gas safety, GOV.UK Boiler Upgrade Scheme, Environment Agency
waste carrier register. Urgent help: National Gas 0800 111 999, 105 power cut line, Ofwat. All links open (Gas Safe
and Ofwat block automated checks, opened by fetch). Not claimed, no official source found: how hard the water is in
each town, and which supplier covers which street ("your water bill names your supplier").

## Checks
Types pass. 390 and 1440 on /plumbers/high-wycombe and /high-wycombe: no sideways scroll, no console errors. Fixed:
notes under links ran into the link (site.css v31), company count without a comma. Form: empty submit shows the error
and focuses the field; example + "hp135ab" opens /brief with "HP13 5AB", trade Plumbing, area High Wycombe.

## Open / your call
- Y-034: the 3 towns' guides share their structure; only the place, districts and live data differ. Rais's own local
  knowledge per town would make each one genuinely different.
- All 7 sizes and the full 29-chapter pass: HANDOVER C2 batch 8, once live.

## Before going live (stages.md: every chapter), 31 Dec, same chat
Pages: /high-wycombe, /plumbers/high-wycombe (guide), /electricians/buckinghamshire (county), /plumbers (hub), plus
/heating-engineers/marlow for links. All 7 sizes (360x640 to 2560x1462), runner scripts rules, type, colour, layout-audit.
Fixed:
- T-038: the small titles beside the job form were the first h2s, the same size as h3s. Now plain styled text in an
  `<aside aria-label="Before you start">`. The join band heading is a full h2.
- W-047: town headline cut from 9 to 6 words: "Builders and trades in <town>" (matches "builders <town>").
- W-002: 2 sentences over 25 words split. W-026: "a sentence or two" reworded.
- Tap targets (44px): job links in the price table and the county links on /<trade>.
- Spacing: the numbered-list indent is now 24px, on the 8px scale (site-wide class, site.css v32).
- G-023: descriptions were 158 to 171 characters; now 119 to 129 characters, about 150 or under.
Result after fixes: no fails at any size on any page, apart from these. Recorded before as exceptions: I-036 (title
starts with the page, not "Hobwell"), L-018 (body line height 1.5 by decision). W-022 and W-030: place and company
names. W-026: "Two-storey extension" is the council planning term.
Chapter 14: 276 internal links on 5 pages, none broken. Title, description, canonical, share image on every page;
structured data parses (BreadcrumbList, Service, FAQPage).
Chapter 10, production build of this branch, 390 wide: largest content shows in 40 to 190 ms, layout shift 0. First visit
to a town after its cached list expires is about 1.5 s (Companies House); repeat visits under 0.1 s. Real phone: Open.
Chapter 9 trust: every fact linked to its source; no invented numbers (all counts from the register or Hobwell data);
"never live" wording kept. Open: real people (homeowner test), real phone and screen readers (HANDOVER A2).

## Ranked upgrades
1. A real local photo per town (Y-038, chapter 13). High impact, needs Rais.
2. Let the quote checker read ?job=&price= so "Check it’s fair" opens pre-filled. Medium impact, small.
3. Per-town guide lines from Rais (who he'd call, local quirks), with his OK on each fact. Medium impact.
4. Refresh each town's Companies House list in the background (daily job) so no visitor waits 1.5 s. Low impact, small.
