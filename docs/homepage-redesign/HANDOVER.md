# Hobwell homepage redesign: handover (31 December 2026)

Start every new chat by reading this file. Branch: `v0/check-hero-green`. The live site (`main`) is untouched.
Never merge to `main` yourself: it auto-deploys to hobwell.co.uk. Branch, push, open a PR, let Rais merge.

## The draft
- Page: `public/hobwell/home-new.html` + `public/hobwell/home-new.css` (preview at `/hobwell/home-new.html`, noindex).
- Grey on purpose: colour and photos come in later steps.

## The plan (design recipe, one step at a time)
1. Purpose and content: done
2. Wireframe (structure, layout, words): done
3. Type: done (Atkinson Hyperlegible Next, chosen from the sources)
4. Colour: done, version 2 built from the sources (v1 reused the old green/gold and looked like the old site). One meaning per colour: blue = press this (#1F5FBF button, #1B4F9C links), green = fine (results and "Sorted."), amber = ask, red = serious, cool neutrals for everything else, dark band #121A26. Role tokens in home-new.css; record runs/2026-12-31-colour.md. Awaiting Rais's verdict.
5. Photos and signature element: done (31 Dec 2026). Hero photo rebuilt from chapter 13 (100 photo rules; scored 42/48 vs 33 for v1, runs/2026-12-31-photo.md): homeowner in her 50s at the kitchen table, quote in front of her, plain van outside, facing into the page, low-key, caption "Quote on the table, van outside: the moment to check." (generated interim, 1024px+ only) and the signature route through the 4 checks (step 3 turns green "Done" after a live check). Record runs/2026-12-31-photo-signature.md. Biggest upgrade: a REAL photo.
6. Final tests (all 2716 rules, real phone speed, 5-homeowner test), then swap it in as the live homepage and switch the whole site to Atkinson

## How every step is done
- Read the rulebook chapter for the step first: `docs/design-rulebook/` (2716 rules, 54 sources plus the headline specialists; `stages.md` says which chapters apply when).
- Apply the sources' strongest positive recommendations, not only their failure rules. Record applied / not applied with reasons in `docs/design-rulebook/runs/`.
- Every run has two lenses: problems (fix them) and ranked upgrades (offer them).
- Verify every claim in code or data before writing it. Never invent numbers.
- Checks: `docs/design-rulebook/runner/` (`rules.js`, `type.js`, `colour.js`, `layout-audit.js`, run in the browser with agent-browser).
  While editing: 2 sizes (390x844, 1440x900). End of a step: 7 sizes (360x640, 375x667, 390x844, 844x390, 768x1024, 1440x900, 2560x1462).
- Work lean on credits: short replies, screenshots only for decisions.

## Decisions so far (don't undo without asking)
- Headline: "Check your builder’s official record before you pay." Built from the new chapter 12 (100 headline rules: Ogilvy, Caples, Schwartz, Wiebe, CXL, NN/g, Dry…), scored 36/44 against 7 other candidates (runs/2026-12-31-headline.md). Test the top 3 with homeowners at step 6. "Sorted." is retired.
- Hero is single-focus: headline, search, then the answer appears directly under the search. "See a real check: Wickes Building Supplies" runs a live check. No card beside the search (it copied the old homepage and broke one-focal-point).
- Wording rebuilt from chapter 11 (runs/2026-12-31-wording-build.md), around the homeowner's word "deposit".
  Lead: "Type your builder’s name and see their company’s official record in seconds. Is it trading? Are its accounts late? Has a director been banned?" Button: "Check this builder". Sources' headline to test: "Is your builder legit? Check before you pay a deposit."
- Proof line: "Reviews can be bought. Official records can’t." Records are cached for a day: never say "live".
- Sections: hero, 4 checks before you pay, quote check, "What’s the catch?" (founder quote is a DRAFT awaiting his wording), no-builder band, final search, footer.
- Font: Atkinson Hyperlegible Next, self-hosted; fluid modular scale (body 18 to 20px, ratio 1.2 to 1.25); body line spacing 1.5 (beats the 4px rhythm rule, recorded).
- Phones/tablets have a Menu button; suggestions choose on release; own empty-search error.
- The watch form sends real emails: never test it with a real address.
- No usage numbers on the page yet (too few checks to be persuasive).

## Records of every run
`docs/design-rulebook/runs/`: wireframe, wireframe-rerun, upgrades, missed-upgrades, type, writing-pass, colour.

## What's left: the whole plan (31 December 2026)
Gathered from LAUNCH.md, MEASURES.md, SITE-MAP.md, runs/2026-12-31-legal-pages.md and runs/2026-12-31-enhance.md.
Done and no longer open: the chapter 14 missed steps (links, head, site-core, measures, noindex, checklist, rollback),
the 5-homeowner test (Rais skipped it; walkthrough instead), the swap itself (PR #268).

### A. Before launch: only Rais can do these
1. Founder quote: send your own words (the homepage "What's the catch?" quote is a draft).
2. Real devices, about 15 minutes, on the #268 preview: iPhone (Safari, VoiceOver on), a Windows PC (Edge, Narrator,
   high-contrast mode, how the type looks), Firefox anywhere.
3. Speed on a real phone: PageSpeed Insights on the #268 preview, mobile. Pass = LCP under 2.5 s, CLS under 0.1.
4. Merge #267, then #268. That is the launch.

### B. Straight after launch (LAUNCH.md list): about 30 minutes
v0 can do: phone and laptop look, one real check, quote hand-off, link check, cookie banner. Rais: a watch sign-up
with a team address, share the link in WhatsApp, Search Console "request indexing" for `/`.

### B2. DONE 31 Dec: company pages and search results on the new design (runs/2026-12-31-company-page-swap.md, runs/2026-12-31-check-search.md)
Search "Wickes" on the new homepage: the answer shows in the new design, but "full check" and "Check this builder"
open the old company page and old results list. So these two come before merging #268, one chat each:
1. Company result pages (/check/<number>) on the new design (lib/pages/check-result.ts exists, behind
   ?design=new). Carry over everything the old route adds: the index rule (isIndexed, robots + X-Robots-Tag),
   company context, local links, FAQ data, work records, petition, the slow-Companies-House streaming. ~3,000 pages
   in Google, so check titles, descriptions, canonical and robots match the old ones before swapping.
2. "Check a builder" search results (?q= names and phones), plus the website, VAT and gas lookups.

### C. After launch: pages still on the old design, one chat each, in this order
1. DONE 31 Dec: "For trades" (/business) live on the new design with the paid forms (PR #269, merge 3748d5c). /prices now lands on the fee section (id="fees", branch v0/trades-fees-anchor).
2. DONE 31 Dec (branch v0/town-pages, on top of v0/trades-fees-anchor): town pages, the 5 trade hubs and every
   trade-in-place page on the new design, index rule unchanged, guides rewritten from sources
   (runs/2026-12-31-town-pages.md). Note: the trade hubs (/plumbers etc.) are done too, so drop them from item 4.
   Before-going-live check DONE (all chapters, 7 sizes, links, speed): PR #270 is ready for Rais to merge.
3. Privacy, once A-legal below is answered.
4. DONE 1 Jan 2027, as stacked PRs (each includes the ones before it; merging #281 alone brings them all):
   #273 design fixes (includes #270-#272), #274 /brief, #275 the 6 tool pages + agreement record page,
   #277 quote compare back inside the quote checker, #278 /rules, #279 /open (repository made public first),
   #280 research hub + 4 studies, #281 /check/companies + /jobs-waiting. Records in runs/ for each.
   After #281 merges, close #270-#280. New work branches from main.
C2 full check DONE 1 Jan 2027: 9 batches, PRs #282 to #293 (each includes the ones before it), records in
   docs/design-rulebook/runs/2027-01-01-*.md. Every page: fails fixed, then the sources' positive recommendations
   scored and the strong ones built.
5. DONE 1 Jan 2027 (PR #294, runs/2027-01-01-cost-pages.md). Was: the job price pages were still old design: /cost and all 56 /cost/<job> pages
   (noindex, linked from town pages). Rebuild them like the others (own chat). Only /privacy is meant to stay old.
5. Terms, after a solicitor.

### C2. Then: every rule on every new-design page (Rais agreed 31 Dec)
Rais asked for "everything the sources recommend". Agreed approach: rebuild the old-design pages first (list C), then
run ALL 29 chapters (stages.md "Before going live", both lenses) on each new-design page, a few pages per chat:
fix every Fail, record Open/Your call, then bring him each page's top upgrades ranked (impact, effort) so he picks
which to build. Never build an upgrade that removes or changes a feature without asking. One runs/ file per batch.
Batches, in traffic order:
1. Homepage (/).
2. Check a builder: /check, search results, /check/<number>, error pages.
3. Quote checker, tools hub, /doorstep.
4. For trades (/business).
5. About, contact, help, accessibility.
6. The 4 guides and /guides.
7. Sign in/up, forgot/reset password, account (mock logged-in data with agent-browser network route).
8. Each page rebuilt under C, once it is live.

### D. Answers needed from Rais (no building)
- Privacy: lawful basis for each use, ICO registration number, how long records are kept.
- Terms: a solicitor's read.
- Real photos: a real homeowner photo for the hero and a founder photo (the biggest trust gain).

### E. Parked on purpose: don't start until the 2-week review
The 2-week and 6-week reviews (MEASURES.md) decide these: compare builders, payment reminders, glossary, no-result
search log, recommend/share, Google Business Profile, builders adding to their record, changelog, new favicon/logo.
No new rule chapters unless Rais asks. Search Console words: recheck monthly.
