# Run: batch 2, the check pages (1 January 2027)

HANDOVER C2, batch 2: /check (search), search results, phone check, /check/<number> (clear, serious, closed) and
the not-found page. Both lenses: problems, then the sources' positive recommendations, scored and built.
Branch v0/check-pages-full-check, stacked on v0/homepage-positive (#284).

## How it was checked
4 runner scripts at 7 sizes on 6 pages (check, check?q=wickes, check?q=01494 123456, check/00445790 Tesco,
check/14999999 dissolved, check/99999999 not found); page outlines read against chapters 1 to 30 (data display 22,
trust 9, ethics 23 and our business 29 weigh most here); facts checked in the code and official sources.

## Problems found and fixed
1. Accuracy, dissolved companies (W-044, D-087, Q-028): a dissolved company showed "Trading for 2 years or more:
   Fine, 3 years so far" and "(3 years trading)". Now the trading row is left out for any company that isn't active
   (the "Active on the register" row already says so), and Key facts show "(closed after N years)" and a "Closed"
   date from the register's date_of_cessation (lib/check/scan.ts, lib/check/public-report.ts, check-result.ts).
2. Accuracy, filing deadline (W-044): every company said "Private companies usually have N days", including plcs
   (182 days). Now "Public companies (plc)" when it applies.
3. "Usually files its accounts: about 0 months" (D-058): now "within a month of its year end"; "1 month" singular.
4. W-061: the website box had placeholder text; the example moved to the hint.
5. L-075: "Companies matching…" was spaced 16px where every other section heading is 24px.
6. W-019 and a small tap target: "see who" is now "Directors on Companies House", a full-size link; "A signed
   check…" is now "Signed check to show before you pay".
7. W-047: "Before you pay <long company name>" now says "this company" when the name is over 4 words.
Runner fixes (false alarms): L-075 measured headings in hidden sections; C-015 missed that a result card's company
name is underlined.

## W-048 title length (decided by Rais, 1 Jan 2027: "Shorten long company titles as suggested")
Company page titles are "Name, Town: company check (est. YEAR) | Hobwell". Over 65 characters, the year is now
dropped first, then the town (app/check/[number]/route.ts pageTitle, TITLE_MAX 65). Titles that fit are unchanged.
Tested as Googlebot: Tesco 66 to 54 characters (town kept), Hengrui Import and Export 90 to 63 (both dropped),
Google UK 62 unchanged. Share titles (og:title) unchanged. Branch v0/company-titles, stacked on #285.

## Pass
Search: combobox, example hint, 2-character minimum (fixed in batch 1), no-results help, sole-trader route, phone
check. Company page: verdict in words and colour, what the record can't tell you, sources dated, filing table,
questions to send, compare, watch, signed check, print, share, correction route, "Was this check useful?".
Streaming: people get the outline first and the real title when the check arrives; crawlers always get the
finished page. Not found: 404 with a way back.

## Positive recommendations, scored (impact x confidence / effort)
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | "Already paid them?" calm next steps on serious results | Q-062, Q-063, O-018, O-046, O-065, H2-030 | 5 | 3 | 1 | 15 |
| 2 | Mark late filings in the accounts table | D-082 | 3 | 1 | 1 | 3 |
| 3 | Compare filing speed with a typical company | D-055, D-090 | 3 | 1 | 2 | 1.5 |
Built 1: on every serious result (closed trade companies already get their own help): card claims (Section 75,
chargeback), bank transfer scams (tell your bank straight away; most victims now refunded, linked to the Payment
Systems Regulator), Action Fraud 0300 123 2040 or online, Citizens Advice consumer helpline 0808 223 1133, numbers
tappable. Facts from the PSR's APP scams page and Action Fraud's contact page (checked 1 Jan 2027); the widely
quoted "£85,000" limit isn't on the PSR page, so not used.
Not built: 2 (deadlines can be extended, so "late" is uncertain; the register's own "overdue" flag is shown),
3 (no real benchmark source yet).

## Checks
Types pass. Runner scripts at 7 sizes on all 6 pages: no fails (W-048 fixed after Rais's decision). No console errors.
