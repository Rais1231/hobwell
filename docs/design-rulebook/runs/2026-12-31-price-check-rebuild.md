# Run: the price check rebuilt inside the quote checker (31 December 2026)

Follows runs/2026-12-31-price-check-links.md (Rais: "both": quick fix #271, then this rebuild).
Code: lib/pages/quote-checker.ts, app/draft/quote/route.ts (served at /tools/quote-analyser). The old page
(lib/pages/quote-check.ts, app/quote-check/route.ts) stays in place for rollback; /quote-check now 308s here with its
query, and anything after # stays in the browser.

## Evidence
Google UK suggestions 31 Dec: "is this quote fair", "is my quote fair", "how much should a plumber charge to <job>".
Section heading: "Is my quote a fair price?". Questions: "How do I know if a quote is fair?" added to the existing set.

## Structure (rules)
- Y-020, E-051: with a job and price in the link, the verdict comes first, in the same answer card and three colours
  as the company check (green fair or good, amber unusually low or a little high, red more than 30% over the range).
- E-052, D-059: rows for their price, the range (with London / out-of-hours shown), how far out, real Hobwell
  prices (10+ people, not for London or urgent), the company facts, the area; then the advice in plain words.
- Y-022, E-056: "What to do next": ask about the price (only when high), questions to ask, ask them to get checked
  (or "checked on Hobwell"), check the company, share or keep, add my price, the confidence question (£2,500+).
- E-054, E-075, E-098: share card (phone share sheet or saved picture), WhatsApp, copy link, more ways; the link opens
  the same result. Y-019: "Try an overpriced example". Y-021: what is saved at each input. Y-024: numeric keyboard.
- Without a result: whole-quote reader first (unchanged), then the price form, then forwarding by WhatsApp or email.

## Every old feature kept
Job list (quote-jobs.js), price, London, out-of-hours, postcode district, company number -> signed facts (303, never
in the link, rate limited), not-found note, Hobwell Price Index real prices, add my price (opt-in), ask-about-price
and ask-to-get-checked messages (WhatsApp, text, email, copy, see the message), "checked on Hobwell" variant, share
card image (/quote-check/og), share, copy link, WhatsApp, more, confidence question, company search, get 3 quotes,
forward by WhatsApp and email (email only once the inbox is ready), price/company after # pre-fill, journey steps
2 and 4, analytics events (same names), noindex on results, WebApplication markup, cost page link, source link.
New: the quote reader's "Compare it with typical prices" fills the price check on the same page; a price-only link
(the "Check the price" email) fills in the price.

## Links pointed here directly
lib/email-templates.ts, lib/whatsapp-quote-check.ts (incl. #price=), lib/mcp.ts, lib/partners.ts, app/llms.txt,
app/api/open/v1/prices, app/d/[district] (leaflet QR), app/tools/quote-widget. The #271 exception is removed.

## Checks
Types pass. Results: tap £140 fair (green), boiler £125 on the high side (amber), boiler £200 high (red), tap £40
London HP13 unusually low (amber), example, price-only, company 00445790 -> "Active plc · 79 years trading · Not yet
checked by Hobwell" with no number in the link, made-up number -> not-found note. #price=&company= fills the form;
bad price shows the error. All 4 runner scripts at 7 sizes on the plain page and 3 results: no fails, except W-022
("WhatsApp", a name) and W-026 ("Five roof tiles replaced", a job name). Fixed on the way: verdict headline was
nearly invisible on the white card (contrast 1.1), one heading gap, long sentences, "just", button labels,
same-text links, line length (card text max 30em), checkbox and fieldset spacing (site.css v37).

## Open
- /quote-compare (2 or 3 quotes side by side) was also merged into this page at launch: check what it did and
  whether it was lost. Needs Rais.
- Browsers that followed the old 308 for one exact link before #271 may remember it (no fix possible server-side).

## Ranked upgrades
1. Group the job list by trade (it's long on a phone). Medium impact, small.
2. Show the price check result on the company page when a company number was given. Low impact.
