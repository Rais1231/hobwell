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

## Open items
- Building other pages: start with chapters 28 (page types) and 29 (our business); ranked next pages in runs/2026-12-31-ten-angles.md.
- Chapters 15 to 17 (enhance, commonly missed, strong additions) applied to sections 2 and 3 and the answer: runs/2026-12-31-enhance.md lists the ranked upgrades still open and 10 more angles worth their own 100 rules.
- Read first for launch: MEASURES.md (success measures + baseline), TESTING.md (5-homeowner test), LAUNCH.md (checklist, rollback, after-launch).
- Missed steps found by chapter 14 (runs/2026-12-31-complete-setup.md: 37 missed, 22 partly). Before the swap: restore dropped homepage links (sign-in/account and 17 more), copy the live head (canonical, Open Graph, favicons, manifest, theme-color, JSON-LD, Vercel Analytics and Speed Insights), decide how the draft loads site-nav.js (cookie consent, Meta Pixel, menu, page turns), define success measures and record a baseline, remove noindex, write a launch checklist and rollback plan.
- Founder quote wording (Rais).
- 5-homeowner test (script not written yet).
- Check type rendering on a Windows PC.
- Search Console words: too thin so far, recheck monthly.
