# Run: privacy rules and answers; header, footer and logo rules and upgrades (1 January 2027)

Rais: privacy answers from 100 rules from top privacy resources; rules from those who work on headers, footers and
logos, and update the site with their best recommendations. Branch v0/privacy-header-rules (stacked on #300).

## Privacy (chapter 33, PV-001 to PV-100)
From the ICO's current guidance, read today and updated for the Data (Use and Access) Act 2025 (all in force since
June 2026): right to be informed, lawful basis, storage and access technologies, DUAA summary. New since 2025:
site statistics without consent (with a way to object); a duty to offer a data protection complaints route,
acknowledged within 30 days.
Inventory from the code: 45 tables; processors Vercel (hosting, files, statistics, AI Gateway), Neon, Stripe,
Resend, Anthropic (reads quote and job photos, through the AI Gateway), Meta (pixel with consent; WhatsApp);
retention already in code: job photos 120 days, doorstep reports 90, unconfirmed reminders 7, look-up counts 30.
Answers drafted for Rais: docs/homepage-redesign/PRIVACY-ANSWERS.md (18 uses: basis and retention; processors and
transfers; what to check). ICO fee paid 1 Jan; the number comes by email.

## Header, footer, logo (chapter 34, HF-001 to HF-100)
Read: NN/g footers; NN/g logo placement (89% more recall top left); GOV.UK header; Evil Martians favicons 2026.
Audit: already strong (logo top left linking home, skip link, labelled nav, one header button, grouped footer with
company details, full icon set and manifest). Built (additions only):
1. "You are here": header and footer links to the current page get aria-current="page" and a visible state
   (site-core.js, for every page including the static homepage) (HF-021, HF-072).
2. The logo link is named "Hobwell, home" for screen readers (HF-004).
3. "Cookie settings" in the footer on every page, reopening the cookie choice (HF-053, PV-039); tested: it shows
   "Allow Meta ad cookies?" again when the pixel is set up.
Not changed: the logo itself (HF-081: recognition builds slowly; the current one passes). Open: a one-page brand
guide (HF-083); the ICO number and a Terms link in the footer when they exist.
Checks: types pass; runner scripts at 390 and 1440 on / and /help: no fails; no console errors.

## Added later: user journeys (chapters 35 and 36) and two privacy facts from the code
Rais asked for 100 rules for spotting confusing journeys and 100 for making journeys really good. Read: Lou Downe's
15 principles (Good Services), GOV.UK "Structuring forms", Microsoft Clarity's behaviour signals, NN/g "Journey
Mapping 101" (Nov 2026). Chapter 35 (CJ-) lists Hobwell's 5 main journeys to walk next.
Privacy answers updated from the code: the database is in the US (Neon, AWS us-east-1), so it's a transfer to name;
the site stores no ID or insurance document copies (only the last 4 characters of the ID number and the insurer
and policy number).
