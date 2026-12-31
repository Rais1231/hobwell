# Run: did the redesign miss any steps? (31 December 2026)

Rais asked for 100 steps from sources on the whole process of making and launching a website, to find missed steps.
Chapter: `14-complete-setup.md` (X-001 to X-100: ISO 9241-210, GOV.UK Service Standard and Service Manual, NN/g,
Just Enough Research, Interviewing Users, Continuous Discovery Habits, Krug, Google HEART, Baymard, Opquast,
Front-End Checklist, web.dev, Google Search Central, schema.org, Open Graph, WCAG, OWASP, ICO, CMA, Companies Act).
Checked against the draft (`public/hobwell/home-new.html`), the live homepage (`index.html`), `next.config.mjs` and
the step records.

## Totals
| Status | Count |
| --- | --- |
| Done | 33 |
| Partly | 22 |
| Missed | 37 |
| Planned in step 6 | 7 |
| Not applicable | 1 |

## Missed or partly done, ranked by what breaks or is lost if we go live without them

1. **Links and routes dropped from the homepage (X-020, X-021, X-024, X-065, X-066).** The live homepage links to 37
   internal pages; the draft to 18. Missing: **sign-in and account** (builders and signed-in users lose their way
   in), /join, /jobs-waiting, /open, /no-lead-fees, /new, /guides, /help, /experiences, /check/companies.
   Fewer homepage links also weakens how Google finds and ranks those pages. Quick to fix.
2. **The page head wasn't carried over (X-043 to X-047, X-063, X-083).** The draft has no canonical URL, no Open
   Graph share tags or image, no favicons, manifest or theme-color, no structured data, and no Vercel Analytics or
   Speed Insights. The live homepage has all of these. Quick to fix; must be done before the swap.
3. **The site-wide script isn't loaded (X-076, X-019, X-037).** `site-nav.js` carries the cookie consent, the Meta
   Pixel, the page-turn transitions and the site menu. Without it, the new homepage either loses consent and
   tracking, or (if the pixel is added alone) tracks without consent. Decide how the draft joins the site's shared
   nav and consent before the swap.
4. **No success measures or baseline (X-012, X-013, X-014, X-084, X-085, X-098).** Nothing defines what "better"
   means (for example: share of visitors who start a check, share who finish one, quote checks started), and no
   baseline has been recorded from the current homepage. Without them we can't tell if the redesign worked.
   Needs: 3 or 4 measures, events on the search and quote check, a 2-week baseline now.
5. **No research with homeowners before designing (X-001, X-003, X-009, X-057), and no old-vs-new comparison
   (X-091).** The 5-homeowner test is planned for step 6; the sources also say to run the same tasks on the old page
   to compare, and to include at least one disabled participant.
6. **Manual accessibility tests (X-053, X-054, X-055; X-052 partly).** The scripts cover contrast, targets and
   structure, but nobody has used the page with VoiceOver or NVDA, keyboard only, 200%/400% zoom or Windows
   high-contrast mode.
7. **Browsers and devices (X-050, X-092).** Only tested in Chromium. Needs Safari on iPhone (most UK phones),
   Firefox, Edge and Windows type rendering (already an open item).
8. **Launch plan (X-093, X-095, X-096).** No launch checklist, rollback plan or after-launch check (links, forms,
   watch emails, analytics) yet.
9. **Competitor review (X-005).** No documented look at what homeowners already use (Checkatrade, MyBuilder,
   Which? Trusted Traders, Companies House itself) and what the homepage must beat.
10. **Feedback and error monitoring (X-086, X-087).** No "was this useful?" on the check answer and no error
    monitoring for the live check calls.
11. **Smaller gaps:** print styles for a check result (X-051); terms of use (X-081: `/terms` redirects to the privacy
    page); a performance budget (X-059); documenting the new components for other pages (X-035); a site word list
    (X-029); no link checker run (X-048); privacy link at the watch form (X-075); the quote form without JavaScript
    (X-049); review by someone who knows homeowners (X-030); content and link inventory of the old page (X-007);
    tree test of the menu (X-023).

## Done (33)
X-008, X-011, X-015, X-016, X-017, X-018, X-022, X-025, X-026, X-027, X-028, X-031, X-033, X-036, X-039, X-040,
X-041, X-042, X-056, X-061, X-062, X-064, X-067, X-070, X-071, X-072, X-073, X-074, X-077, X-078, X-079, X-080, X-082.

## Planned in step 6 (7)
X-058 and X-060 (real-phone speed), X-068 (remove noindex at the swap: now written into the handover), X-088,
X-089, X-090 (5-homeowner and five-second tests), X-092 (real devices).

## Partly (22)
X-002, X-004, X-006, X-007, X-010, X-019, X-024, X-029, X-032, X-034, X-037, X-038, X-048, X-049, X-052, X-065,
X-069, X-075, X-081, X-094, X-099, X-100.

## Not applicable (1)
X-097 (telling existing users about the change: the homepage has no signed-in-only features that change).

## Fixes built (31 December 2026), from the sources rather than by copying the old homepage
Rais: "remember we are building from their recommendations, not our original design." So nothing was restored just
because the old page had it; each item is in because a source asks for it.

- **Links (X-020 to X-022, X-024; NN/g homepage guidelines).** Sign in is now in the header, last of the utility
  links (NN/g), and in the trades footer. The footer carries the secondary routes the sources list: help, guides,
  how we're open (/open, Stanford: openness builds credibility), jobs waiting for trades, privacy and cookies,
  accessibility. Not brought back: /experiences (illustrative examples, F-073 / V-025), /new, /no-lead-fees and /join
  (duplicates of /business), /check/companies, the Wickes link (the page already runs that check in place).
  Homepage links to site pages: 16 before, 21 now (the live homepage has 27).
- **Head (X-041 to X-047; Search Central, Open Graph, schema.org, Front-End Checklist).** Canonical to "/",
  theme-color from the new palette (#121A26, not the old green), favicons, manifest, Open Graph and Twitter tags
  echoing the new headline (H-090), a new share image made from the new hero (img/share/home-new.jpg, 1200x630),
  Organization data now with the legal name, company number, founder, address and email (CH, all verified on the
  page), and WebSite search.
- **Analytics (X-063, X-083).** Vercel's cookieless analytics and Speed Insights, live site only.
- **Consent and shared behaviour (X-076; ICO/PECR).** New `site-core.js` carries only what the sources require or
  recommend: the cookie choice and Meta Pixel (nothing loads before Accept; Reject equally easy; Global Privacy
  Control respected), page prefetching (web.dev) and ad-tag attribution. The banner is rebuilt from the new tokens with
  two equal buttons. The old menu panels, page-turn transitions and "next page" band are old-site design choices, not
  source recommendations, so they are not carried over (Rais to confirm). At the swap, site-nav.js should load
  site-core.js instead of keeping its own copy.

Checks at 390 and 1440: rules, type and colour as before; no contrast fails, no small tap targets, no overflow.
Open: on phones the cookie banner covers the search on a first visit (as on the live site today). NN/g advises a
banner that doesn't block the main task; a slimmer one-line banner is an upgrade.

## Next steps built (31 December 2026, second pass)
- **Success measures and baseline (X-012 to X-014, X-084, X-085, X-098):** `docs/homepage-redesign/MEASURES.md`
  (HEART). Cookieless Vercel Analytics events on the draft: Check started (with how), Check answered, Check rated,
  Quote check started, Watch requested. Baseline from the database: 26 checks by 13 visitors since 20 Dec; 0 watch
  sign-ups. Rais still to read homepage visits from the Vercel dashboard.
- **Feedback (X-086):** "Was this check useful?" under every answer, three answers, anonymous, saved through the
  existing `/api/feedback` (new question `check-useful` in `lib/visitor-feedback.ts`, server-side allowlist). Tested
  with the request intercepted, so no test row reached the database.
- **Launch checklist, rollback plan, after-launch check, performance budget (X-059, X-093, X-095, X-096):**
  `docs/homepage-redesign/LAUNCH.md`.
- **Research and testing plan (X-001, X-003, X-057, X-088 to X-092):** `docs/homepage-redesign/TESTING.md`
  (interview first, five-second test, tasks, old vs new, at least one disabled participant).
- **Privacy at the point of collection (X-075):** "How we use your email" link in the watch form.
- **Quote form without JavaScript (X-049):** the quote no longer has a form name, so it can never end up in an
  address; without JavaScript the button simply opens the quote checker.
- **Print (X-051):** print styles keep the content and the answer, drop the search, forms and photo, and print link
  addresses.
- **Link check (X-048):** every link on the draft answers 200.
- **Keyboard (X-053, part):** tab order runs skip link, logo, menu links, sign in, header button, search, button,
  sole-trader link; every stop has a visible 3px outline (the search box shows it on its frame).
- **400% zoom (X-054, part):** at 320px wide there is no sideways scrolling; rules and colour checks pass.
- **Speed (X-058, local):** LCP is the headline text, CLS 0. Real-phone 4G test stays in step 6.

Still open: competitor review (X-005), screen-reader and Windows high-contrast tests (X-053, X-055), Safari and
Windows (X-050), error monitoring (X-087), terms of use (X-081), documenting components (X-035), word list (X-029),
tree test (X-023), and everything that needs real homeowners (TESTING.md).

## Third pass: the remaining things the sources rate highly (31 December 2026)
- **Competitor review (X-005):** `docs/homepage-redesign/COMPETITORS.md` (Checkatrade, MyBuilder, Rated People,
  TrustMark, read 31 Dec). They only vouch for their own lists and lead with reviews and guarantees. What only Hobwell
  offers is now said under the search: "It works for the builder you’ve already found, listed with us or not."
- **Error monitoring (X-087):** script errors, failed promises and failed checks are counted as cookieless events
  (`Page error`, `Check failed`) with no personal data.
- **Cookie banner (NN/g: never block the main task):** slimmer and shorter; at 390x844 it now starts below the search
  button (699px vs 665px). The link says "Cookie details" (P-037).
- **Components and word list (X-035, X-029):** `docs/homepage-redesign/COMPONENTS.md`.
- **Screen-reader names (X-053, part):** the accessibility tree reads correctly: one h1, labelled search combobox,
  named regions per section, links that make sense alone. A real VoiceOver/NVDA pass is still in LAUNCH.md.
- Checks at 360, 390 and 1440: rules, type and colour as before; no contrast fails, no overflow.

Not done, and why: terms of use (X-081) are a legal document and should come from a solicitor or a reviewed template,
not be written here; Safari, Windows high-contrast and NVDA need those devices (LAUNCH.md); tree test and the
homeowner tests need real people (TESTING.md).
