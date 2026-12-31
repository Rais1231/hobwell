# Launch checklist, rollback plan and after-launch check (31 December 2026)

From the GOV.UK Service Manual, the Front-End Checklist, Opquast and Google Search Central (chapter 14: X-059,
X-067, X-068, X-093 to X-096). Rais merges; nothing goes to `main` without him.

## Before the swap (all must be ticked)
- [x] 5-homeowner test: Rais chose to skip real sessions (31 Dec 2026). Replaced by a scripted walkthrough of the 4 test
      tasks on the launch branch at phone size (runs/2026-12-31-launch-walkthrough.md). Weaker evidence: no real people.
- [x] Baseline numbers recorded (MEASURES.md): from the database. page views from Vercel Web Analytics (on); custom events need Pro, see MEASURES.md
- [x] Full rulebook run at all 7 sizes (chapters 1 to 14): 23 pages pass, 31 Dec 2026 (runs/2026-12-31-full-sweep.md)
- [ ] Manual checks. Done 31 Dec 2026 on the #268 preview: keyboard only (skip link first, 3px focus ring); 400% zoom
      (320px, no sideways scroll); Firefox at 390 and 1440 (homepage, quote check, menu, no errors); iPhone 14 size
      in Chrome; Windows high-contrast (forced colours: every button, box and link still visible); what a screen
      reader is given (skip link, landmarks, one h1, search box named, status region for the answer); Lighthouse
      accessibility 100. Search suggestions and the inline answer: checked in a normal browser (the preview's bot
      protection blocks automated browsers, by design). Edge is Chrome inside, so covered.
      Can't be done from here: real Safari/iPhone (WebKit won't run on this machine), VoiceOver and NVDA by ear,
      Windows font rendering. A 2-minute look on Rais's iPhone covers the riskiest of these.
- [x] Speed, 31 Dec 2026: Lighthouse 12 (what PageSpeed Insights runs: mid-range phone, slow 4G) on the #268 preview.
      / perf 100, LCP 1.3 s, CLS 0, TBT 40 ms. /check, quote checker, a guide: perf 100, LCP 1.2 s, CLS 0.
      Accessibility 100 on all four. Old live homepage for comparison: perf 96, LCP 2.7 s (over budget).
      INP can't be measured in a lab; TBT (40 ms) is its stand-in. Real-phone INP shows in Speed Insights after launch.
- [x] Founder quote: Rais's idea, edited with the wording rules (runs/2026-12-31-founder-quote.md); he can still change it
- [x] Decide: page turns and menu panels on other pages (old design) stay or go. Rais: they go; each page loses them when it is rebuilt
- [x] Page list agreed and the merges in SITE-MAP.md added as 301 redirects (158 to 83 now)
- [x] At the swap: add swapRedirects (old guides) in next.config.mjs (on #268)
- [x] site-nav.js changed to load site-core.js, so consent and the Meta Pixel live in one place (31 Dec 2026)

## The swap
Prepared on branch `v0/launch-swap` (31 Dec 2026), as one pull request on top of PR #267. Merging it is the launch.
- `/` is the new homepage (`index.html`); the old one is `home-old.html`, noindex, for the rollback.
- Served from the new pages at their real addresses (next.config.mjs `pages`): help, about, contact, accessibility,
  check, doorstep, business, tools, quote checker, guides (hub + 4), sign-in, sign-up, account, forgot and reset
  password. noindex removed from the public ones; account pages stay noindex. `/draft/*` addresses 301 to the real ones.
- swapRedirects added (old guides); the sitemap lists the 4 new guides.
- Not swapped, on purpose: `/privacy` (3 legal items open); company result pages `/check/<number>` (the old page
  carries the index rule, local context and FAQ data that Google sees; the new one doesn't yet); town and
  trade-in-town pages (their "only index once enough businesses are listed" rule isn't on the new template yet).
- /check with a search (?q=, ?site=, ?vat=, ?gas=, ?save=) still uses the old page: the new one has no results list.
- /business is not swapped: the new page has no paid support forms (Stripe ?paid= return) or ?claim= landing.
- Tested on the branch: every swapped address answers 200 with the right canonical and robots; all 33 internal links
  on them answer 200; old guide addresses redirect. Fixed: the homepage photo used a relative path that broke at `/`.
Original steps, for reference:
1. Copy `home-new.html` to `index.html` (same URL, `/`, so no redirects are needed: X-094).
2. Remove `<meta name="robots" content="noindex, nofollow">` (X-068); remove the "Step x of 6" note and grid overlay.
3. Check the canonical, Open Graph image and JSON-LD point at `https://hobwell.co.uk/`.
4. Keep the old page as `public/hobwell/home-old.html` (noindex) for the rollback.
5. Run `node scripts/stamp-hobwell-assets.mjs` if the site's asset stamps need it; open a PR; Rais reviews and merges.

## Performance budget (X-059)
On a mid-range phone over 4G: LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms. Measured locally on 31 Dec 2026 at 390px: LCP is
the headline (text, not an image), CLS 0. Phones download no photo.

## Rollback plan (X-095)
If checks stop working, the page breaks on a common device, or "Check started" falls well below the baseline for
3 days: revert the merge commit in GitHub (one click, "Revert" on the PR), which restores the old `index.html`.
Vercel redeploys `main` in about a minute. Nothing in the database changes with the homepage, so a revert is safe.

## Straight after launch (X-096)
- [ ] Open hobwell.co.uk on a phone and a laptop: headline, photo (laptop), search suggestions, Wickes example
- [ ] Run one real check; the answer, "Done" on step 3 and "Was this check useful?" appear
- [ ] Watch form: test with a team address only (never a real customer's)
- [ ] Quote form opens the quote checker with the text filled in
- [ ] All links answer 200 (the link check in the runner)
- [ ] Vercel Analytics shows page views for `/` (custom events like `Check started` need Pro; on Hobby, count checks in the database)
- [ ] Cookie banner appears on a fresh visit; Reject works; nothing loads from Meta before Accept
- [ ] Share the URL in WhatsApp: the new preview image shows
- [ ] Search Console: request indexing of `/`, then check it after a week (X-069)
