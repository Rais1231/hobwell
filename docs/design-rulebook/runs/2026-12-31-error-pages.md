# Run: Error pages built from scratch (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. Nothing from the old error pages. `lib/pages/error-pages.ts`.

| Page | Rule | What it does |
| --- | --- | --- |
| Page not found (404) | Y-091, M-098, E-094; GOV.UK "page not found" pattern | Says it plainly, how to fix a typed or pasted address, asks to be told about broken links, then a builder search and the main links |
| No company with that number (404 on a check) | Y-089 (say what was searched), M-016 | Names the number searched, says what a company number looks like (8 characters, like 01234567 or SC123456), offers a search by name |
| We can’t reach Companies House right now (503) | Y-092; GOV.UK "service unavailable" pattern | What happened, that the visitor did nothing wrong, try again in a few minutes (Retry-After), a Try again button and a direct link to the company on Companies House |
The draft check page now uses these when a company isn't found or Companies House doesn't answer.

Runner fix: button word counts ignore screen-reader-only extras such as "(opens in a new tab)".
Checks at 390 and 1440: pass except I-036 and L-018. Open: an "expired link" page (Y-094) needs the real expiry times
of watch and sign-in links from the code first.
