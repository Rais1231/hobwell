# Run: price check links (31 December 2026)

Found while building upgrade 2 from runs/2026-12-31-town-pages.md ("pre-fill the quote checker").

## Problem (live since launch)
The site map merged /quote-check into the quote checker (/tools/quote-analyser) with a 301. The new checker reads
pasted quote text only. The old page's "Is this quote fair?" check was lost: job + price against typical UK prices,
Hobwell Price Index (real prices from 10+ people), "add your price", company check by number (signed token), a result
anyone can share (/quote-check/og card), the example. Links that still send people there with a job or price:
emails (lib/email-templates.ts), the WhatsApp quote bot (lib/whatsapp-quote-check.ts, incl. #price=), MCP (lib/mcp.ts),
partner pages (lib/partners.ts), the widget (app/tools/quote-widget), llms.txt and the open prices API.
Checked on hobwell.co.uk: /quote-check?job=leaking-or-dripping-tap&price=140 -> new checker, no answer about £140.

## Decision (Rais, 31 Dec): both
1. Quick fix now (this PR): next.config.mjs redirects only the bare /quote-check. With job, price, company, co,
   example, or utm_medium=quote-check (WhatsApp), the old page opens again and answers. Old design, nothing lost.
2. Next, own chat: rebuild the price check inside the new quote checker, every feature above, from the rules
   (ch 28 tool pages, ch 22 data display, ch 29), then point all those links at it and remove this exception.

## Checks
Bare /quote-check and the leaflet link (/d/<district>) still 308 to the new checker. Job + price: "£140 looks fair".
Price only, WhatsApp link, example: old page opens (200). No console errors.
Known, carried into the rebuild: browsers that already followed the 308 for an exact link remember it; the price-only
email link opens with an empty price box (the old page only fills it when a job is given; same before launch).
