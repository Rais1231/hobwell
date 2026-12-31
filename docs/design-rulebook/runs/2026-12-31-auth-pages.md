# Run: Sign in and create an account, built from scratch (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. Nothing from the old auth page's design or words (no "Welcome back.", no
side panel with example saved companies, no "no lead fees" line). Behaviour kept exactly: it's the product, not the
design (same API calls, hidden anti-bot field, claim hand-off, trade account creation, conversion pair, safe "next"
redirect, error mapping) in `public/hobwell/auth-new.js`.

| Part | Rule |
| --- | --- |
| Separate pages: "Sign in to Hobwell" and "Create an account" | GOV.UK one thing per page; Y-070 |
| What you get before the fields; the value changes with homeowner or trade | Y-069; facts from the trades rebuild (fee only when chosen; ID and insurance checked after) |
| "Who are you?" as two large radio choices | F-rules: radios for 2 to 5 options, 48px targets |
| Labels above, one column, autocomplete, email keyboard | LUKEW, F-rules |
| Password rule shown before typing; "Show password" button | Y-071 |
| Errors start "Error:", say what to do, and don't reveal if an account exists | Y-072, GOV.UK error messages |
| "Free. You can delete your account at any time." with Privacy | Y-074, R-040 (deletion exists in the account page) |

Tested without real data (fetch intercepted): empty form error, wrong-password error, show password, sign-up with
?claim switches to a trade account with the claim message.
Runner: radios inside a 48px label and the off-screen anti-bot field no longer count as small tap targets.
Checks at 390 and 1440: pass except W-022 ("Sign in to Hobwell": a name), I-036, L-018.
Still to build: the account home (Y-073: the user's saved companies and watches first) and forgotten password.
