# Run: the trade dashboard on the new design (1 January 2027)

Found during the trade-joins journey walk: /trade (public/hobwell/trade.html, 2,337 lines) was still the old design,
so a trade moved into a visibly different site exactly when handing over ID and insurance (GJ-034). Rais: "Rebuild
the trade dashboard". Branch v0/trade-dashboard (stacked on #306).

## Method: keep every feature, change only the design
- The behaviour (about 1,550 lines of script) moved UNCHANGED to public/hobwell/trade-new.js. Only the HTML it
  builds was translated: 147 old class combinations mapped by rules (buttons, badges by tone, notices, cards,
  fields, rows, icons, chat bubbles, step dots), each reviewed in a before/after table. The script finds elements
  only by ID and data attribute (checked), so class changes can't break behaviour. Same for check-ins:
  public/hobwell/checkins-new.js (checkins.js kept for the old account page).
- New page lib/pages/trade-page.ts on the shared shell (site header, footer, fonts, tokens); app/draft/trade;
  /trade now points there (next.config). Old trade.html and checkins.js stay for rollback.
- Parity checks: all 144 IDs the script uses and all 180 of the old page's IDs are present (only the old
  "main-content" wrapper is replaced by the shell's main); every data attribute count matches (copy 8, pause 4,
  setting 5, stage 3, total 3, checkins 1); no duplicate IDs; the same 20+ requests in the same places.
- Styles: a scoped .dash block in site.css (v79), tokens only: fields, switches (44px), badges, notices, bubbles,
  dots, menu, nested boxes flattened into divided rows (L-034), a visible +/– on credential rows (CJ-039).

## Journey changes (from the trade-joins walk)
- Order: jobs first for working trades, then "Get ready for jobs" (ID and insurance, step 2) and "Match fees"
  (the card, step 3), as /business promises. Before, the card came first and both sat below free-slot offers.
- The deposit note said bank details were "below"; they are above. Fixed.
- Placeholders that held examples moved into hints (CJ-056). Tab title uses " | Hobwell".

## Checks (made-up data only, faked in the browser; nothing real read or written; Stripe not contacted)
Scenario A, a new trade; scenario B, an established trade (jobs new and chosen, card, fee, quote link, sign-off,
customer, listed record, checked bank details). Phone (390) and computer (1440):
- Every section renders; no console errors. Pause menu opens and closes with Escape; a switch saves (PATCH) and
  announces; step 2: Photo ID → "Being checked" and the missing list updates; step 3: "Add a card" posts and
  follows the redirect. Video: trade-dashboard (about 15 seconds).
- Layout runner: no contrast fails, no overflow (a checkbox inside a field was widening the page at 390: fixed),
  tap targets 44px except links inside sentences (exempt).

## Open for Rais (existing features, not changed)
1. The dashboard shows real trades "Partly a preview": the missed calls, quiet quotes and cancelled slots are
   made-up examples. The sources (and Rais's own rule: never invent) suggest removing or clearly separating them.
2. The heading greets by time of day ("Afternoon, Sam."); the account page rebuild dropped that (Y-073).

## Decided later the same day (Rais: "do what the resources and tools recommend")
Both open items done, following the sources and Rais's own rule (never invent):
1. Made-up examples removed. Checked in code first: the three switches (auto-catch missed calls, nudge quiet
   quotes, fill gaps) were saved but used NOWHERE on the server (autoCalls/autoQuotes/autoGaps only in the account
   route and schema), and the missed-call chats, quiet quotes and cancelled slots were hard-coded examples. Removed:
   the "Partly a preview" notice, the hero switch, the three sections, their script (example data, renderers,
   example buttons). No public page advertised them (checked). Database columns left untouched.
2. Pause kept (real: lib/matching.ts skips paused trades), renamed "Pause new jobs", with a true banner: "No new
   jobs are sent to you until then. Jobs you already have carry on as normal." Messages "New jobs paused." /
   "New jobs are back on."
3. Time-of-day greeting replaced by "Your dashboard" (Y-073, as on the account page); the business line above stays.
Checked on phone and computer: no example content, only real switches, pause/resume saves and announces, no
console errors, contrast and overflow clean.
