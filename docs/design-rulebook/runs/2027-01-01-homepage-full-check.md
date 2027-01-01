# Run: full check of the homepage, all chapters (1 January 2027)

HANDOVER C2, batch 1. Stage "Before going live" (stages.md): chapters 1 to 30, both lenses.
Branch v0/homepage-full-check, stacked on v0/companies-jobs-pages (#281). Page: public/hobwell/index.html.

## How it was checked
- Measured: the 4 runner scripts at all 7 sizes (360, 375, 390, 768, 844 landscape, 1440, 2560); every link on the
  page (all 200); head tags; page weight (about 126 KB of HTML, CSS and JS before images); lab Web Vitals.
- In the browser: skip link, landmarks, heading outline, empty links and buttons, alt text, tabindex, aria-hidden,
  the search combobox (arrow keys, Escape, active option), reduced-motion and forced-colours styles, prefetch, the
  search with JavaScript off (plain GET form to /check), odd input (O'Brien, one letter, zoë, a phone with spaces).
- Read: every rule in chapters 1 to 30 against the page, its claims checked against the code or the linked source.

## Problems found and fixed (3)
1. W-045 / R-001 (name the source): the Section 75 line had no source. Now: "Job over £100? Put at least the deposit
   on a credit card. Under Section 75, the card company shares responsibility if the job goes wrong, up to £30,000."
   linked to Citizens Advice ("Getting your money back if you paid by card or PayPal"). The old wording "Paying more
   than £100?" was slightly wrong: Section 75 is about the price of the job (over £100, up to £30,000), and it
   covers the whole job even if only the deposit goes on the card.
2. G-038 / X-024 (no orphan pages): the research pages were linked only from /developers. "Research" added to the
   footer Company column on every page (lib/pages/shell.ts and the homepage). The column now has 8 links (I-014
   says about 7: accepted, it belongs beside "In the open").
3. M-030 / I-046 (very short input, visible state): a one-letter search from the homepage landed on /check showing
   "Type at least two letters…" and "Searching Companies House…" together under "Companies matching 'o'". The page
   now only starts a name search from 2 characters, the script hides the results area when it refuses one, and the
   message uses a numeral (lib/pages/check-search.ts).

## Pass, by chapter (nothing else failed)
1 Information, 2 Words, 3 Layout, 4 Visual, 5 Type, 6 Colour: pass (runner scripts clean at 7 sizes; hierarchy fixed
in the 31 Dec design review). Claims proved: "56 common jobs" = the price check's 56 options; Citizens Advice and
TrustMark linked. 7 Forms and search: pass (visible label, hint, combobox pattern, example search, Enter submits,
works without JS). 8 Accessibility: pass on everything automatable and browser-checkable (the 4 footer navigations
are labelled by their headings). 9 Trust: pass. 10 Speed: lab pass (CLS 0). 11 Wording, 12 Headlines: pass
("Check your builder's official record before you pay.", 8 words). 13 Photos: pass except the interim photo (Open).
14 Setup: pass (head tags, icons, manifest, structured data, security headers, CSP enforced, sitemap, consent).
15 Enhance, 16 Commonly missed, 17 Strong additions: pass or already built on 31 Dec (runs/2026-12-31-enhance.md).
18 Search: pass once Research is linked. 19 Email: N/A on the homepage. 20 Brand, 21 Marketplace (homepage-facing
parts), 22 Data display (the example result), 23 Ethics: pass. 24 Experiments: pass (no A/B tests at this traffic,
X2-081). 25 Support: pass. 26 Landing: N/A until there are campaigns. 27 Security: pass (security.txt, Global
Privacy Control honoured). 28 Every page: pass. 29 Our business: pass. 30 Weak points: groups 1 to 6 and 8 applied
on 31 Dec; group 7 waits for real reviews.

## Open (needs real people, devices or data)
- Real phone speed: LCP, INP, CLS on a mid-range phone (S-001 to S-006, X-058): PageSpeed Insights on mobile (Rais).
- Real devices and assistive tech: iPhone with VoiceOver, Windows with Edge, Narrator and high contrast, Firefox
  (A-089, X-053, X-055, T-069).
- Five-second and first-click tests with 5 homeowners (I-064, H-093, X2-082). Rais skipped these for launch.
- Real hero photo and founder photo (F-077, R-004, A-037).
- Independent reviews once real ones exist (R-020, A-034, chapter 30 group 7).

## Your call (differs from a rule on purpose)
- No homeowner comparison page (A-001, chapter 30 HW-044): comparison pages were merged into For trades at launch and
  the site map adds no pages.
- Footer Company column at 8 links (I-014 "about 7").

## Risk to watch
- "56 common jobs" is typed into the static homepage. If jobs are added to the price check, it goes out of date
  (W-098, R-048). See upgrade 2.

## Upgrades: the strongest recommendations not done yet, ranked (impact, effort)
1. Real photos: a real homeowner photo for the hero and a founder photo (F-004 "a real photo beat stock by 35%",
   R-004, R-056, A-037). Impact: highest trust gain. Effort: Rais supplies photos; swap is small.
2. Price count from live data: render "56" from the price check's job list instead of typing it (R-048, W-098,
   P-100). Impact: prevents a wrong number. Effort: small.
3. "Was this useful?" one question on the check result, as the leading signal at this traffic (X2-084, E-092,
   X-086). Impact: the only feedback loop on the core task. Effort: small to medium (belongs with batch 2).
4. The 5-homeowner five-second test on the headline and first screen (I-064, H-093, X2-082). Impact: confirms or
   corrects the biggest assumption. Effort: Rais's time, free.
5. Independent reviews (Google or Trustpilot) shown once real (R-020, R-021, A-034). Impact: high once they exist.
   Effort: collecting them takes time; showing them is small.

## Upgrades 2 and 3 built (1 January 2027, Rais: "Build upgrades 2 and 3"), branch v0/homepage-upgrades
- Upgrade 2: the homepage's "56 common jobs" is now written at every build from the price check's job list
  (scripts/sync-job-count.mjs, run in npm run hobwell:assets; parses public/hobwell/quote-jobs.js exactly as
  lib/quote-check.ts does; marker <strong data-job-count>). The homepage stays a static file, so speed is unchanged.
  Tested: leaves a correct number alone, corrects a wrong one, and stops the build if the list can't be read.
- Upgrade 3: "Was this check useful?" at the end of "Before you pay" on every company check page
  (lib/pages/check-result.ts), the same 3 answers as the homepage's in-place check, stored anonymously as question
  'result-useful' (lib/visitor-feedback.ts) so it can be compared with the homepage's 'check-useful' in the weekly
  summary. Tested with the request intercepted (nothing saved): sends {question, answer}, thanks, locks the buttons.
- Also fixed on the company page: the Section 75 line had the same slip as the homepage ("Over £100 on a credit
  card?"): now "Job over £100? Put at least the deposit on a credit card."
- Company page flags W-048 (title 66 characters), W-019 and one tap target were there before; they stay for batch 2.
