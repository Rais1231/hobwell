# Run: company check pages (/check/<number>) on the new design (31 December 2026)

Rules used (positive recommendations): ch 28 Y-007 to Y-016 (verdict first, rows worst first with meaning, source
and date for every fact, limits, filing timeline, next step, watch/share/print/report, the company's own view,
same words and colours, structured data and title), Y-001 to Y-006 (every page), ch 22 (record as a table), ch 23
(fairness to the company: its statement, corrections, claim), ch 14 X-041 to X-049 (search settings unchanged).

## Kept from the old page (every feature)
Verdict and summary; record rows; every signal with its reason and source (now behind "Every finding, with its
source"); key facts (incorporated, years trading, office area, next accounts and statement due, how long it usually
takes to file, directors with link); the company's own statement; filing history; supplier payment report; "About
this company", FAQ and work records (server-built, same HTML Google reads); the rescue box for closed companies;
ask them to get checked (WhatsApp, text, email, copy, counted) and "tell me when they're checked"; questions with an
editable message and the invite line; deposit advice; compare quotes (/brief with the trade); watch this company;
share, share as a picture, signed check (/verify), print; correction email (pre-filled); claim / see Hobwell record;
check another; save to your account (and ?save=1 after sign-in); people-checked count and the /api/check/seen call
that feeds indexing by demand; VAT and Gas Safe numbers from the browser extension (?vat=, ?gas=); sources line.

## Search settings: identical to the old page
Checked on 3 companies (indexed, not indexed, not found): same title, description, robots meta and X-Robots-Tag,
canonical, share title and image, BreadcrumbList (with the local trade/town crumb), Organization and FAQPage data.
Crawlers get the full page; people get the outline at once when Companies House is slow, then the check.

## Changed, approved by Rais (31 Dec 2026)
1. The "Serious / Ask first / Good standing" slider is replaced by the coloured status word, as on the homepage (Y-015).
2. The 4 big numbers under the verdict (years trading, months to file, days to pay suppliers, things to ask) now sit in
   "Key facts" and the payment report (chapter 15: no decorative stats; the facts themselves are kept).
3. The old per-company "Before you pay a deposit" list is now the record rows plus "Every finding" (same facts, once).
