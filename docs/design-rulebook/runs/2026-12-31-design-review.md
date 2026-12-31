# Run: design review of the live new-design pages (31 December 2026)

Rais: "what would those experts say seeing this, and what adjustments would they make, because I feel a lot is still
problematic". Looked at the homepage, a company check, For trades and the quote checker at 1440 and 390, through the
rulebook's visual experts (RUI, GOV, NN, MB, EL, CARBON, MAT, BUT, LAWS, KRUG, LIND, TUCH). Measured: sections,
headings, buttons, words by text size (35 to 40% of words on the homepage and company page were small grey text).

## Kept (they'd approve)
One meaning per colour; the homepage opening (one headline, one search, a photo); phone layouts; the company verdict
card and the 4-step route.

## Findings and decision (Rais chose 1 to 6; 7 and 8 not now)
1. Every section shouts at the same volume (V-004, I-069, I-015). Fixed: three tiers on result pages.
   Company page: the answer (hero + record) / "Before you pay <name>" as ONE section (questions, ask them to get checked,
   safest way to pay, watch) / "More about <name>" in a quieter section (filings, key facts, statement, payments,
   About this company, share or put right, check another). Quote checker: "What to do next" blocks are parts of one
   section, not separate cards. Town and trade pages: no alternating grey bands; the dark check band and the join band
   stay as the two deliberate changes of tone.
2. Too much small grey text (T-048, Krug). Fixed on the homepage: one line under the search ("Free. No sign-up. The
   builder never knows it was you." + the Wickes example); the rest moved to a 3-point trust strip at normal size under
   the hero (sources, works for any builder incl. sole traders, independent). Nothing removed.
3. Too many identical buttons (Von Restorff, L-061, GOV one main button). Fixed: company hero has one button ("What to
   do next") with Send / Save as links; message rows are one "Send on WhatsApp" button plus "Other ways to send it"
   (text, email, copy) on the company page and the quote checker; quote checker share row is one button plus links;
   For trades "Book this" / "Ask about it" are links (screen readers hear which package).
4. Page width changes (MB, EL, L-026, L-031). Rule now: reading sections two-thirds; full width only for the hero, the
   4-step route, card rows and the trust strip. Existing pages already follow it after fixes 1 and 5.
5. Boxes inside boxes (L-083, L-034). Fixed in site.css: cards have no outline; on white sections a card is a soft
   grey surface; a card inside a card is just its content.
6. Record rows: answer far from the question (L-032, GOV summary list). Fixed: rows are at most 36rem wide; a wrapped
   answer stays right-aligned.
7. Two endings on the homepage (Krug, Hick): not chosen.
8. Crossed zeros in prices: not chosen.

## Checks
Types pass. All 4 runner scripts at 7 sizes: homepage, quote checker result, /high-wycombe and /plumbers/high-wycombe:
no fails (W-022 names, W-026 job names, W-030 company names, I-036, L-018 excluded as before). Fixed on the way: a
6-word button, uneven heading gaps, long lines in the trust strip and the message preview, the hidden "Found on their
page" heading coming before the record heading, the homepage photo margin, legacy text width.
Still failing, unchanged by this run, for the 29-chapter pass (HANDOVER C2): company page W-048 (title 66 characters),
W-019 ("see who", "A signed check..."), one tap target ("see who"); For trades W-002 (27-word sentence), W-019 ("See
jobs waiting near you"), W-020 (two "Sign in" links), W-061 (placeholder as example), L-075 (runner reads a negative
gap: a runner bug to fix). Company page actions tested: copy (falls back politely when the clipboard is blocked),
"Other ways to send it", the hero button target. No console errors. site.css v42.
