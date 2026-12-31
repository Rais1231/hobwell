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

## Ranked upgrades
1. A real local photo per town (Y-038, chapter 13). High impact, needs Rais.
2. Let the quote checker read ?job=&price= so "Check it’s fair" opens pre-filled. Medium impact, small.
3. Per-town guide lines from Rais (who he'd call, local quirks), with his OK on each fact. Medium impact.
