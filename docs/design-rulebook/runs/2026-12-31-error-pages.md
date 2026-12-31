# Run: Error pages (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. Structure from ch 28 (Y-091 to Y-094) and GOV.UK's error page patterns.
Nothing from app/not-found.tsx.

| Page | Draft | Built from |
| --- | --- | --- |
| Page not found (HTTP 404) | /draft/not-found | Y-091: say it plainly (GOV.UK's two lines about typed and pasted addresses), the builder search (the site's main task) and 3 main links |
| Service down (HTTP 503, Retry-After 300) | /draft/unavailable | Y-092: what happened, when to try again, how to get help, and the official register so a check can still be done |
| Expired link | already in /draft/reset-password | Y-094: says links last 1 hour and once, with "Get a new link" |
| Empty states | already in /draft/account | Y-093: one line and the first action |

Removed while drafting: "Nothing you entered has been lost" (can't be promised for every failure) and an inline
onclick (a plain link reloads the page and works without JavaScript).
Checks at 390 and 1440: both pass (only I-036, L-018 excluded as before).
At launch: app/not-found.tsx renders notFoundPage(); server errors show unavailablePage().
