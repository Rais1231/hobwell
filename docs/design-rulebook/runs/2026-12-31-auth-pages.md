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

## Forgotten password and new password (drafts: /draft/forgot-password, /draft/reset-password)
One page, five states, each with its own heading (focus moves to it): Reset your password, Check your email, Choose a
new password, Password changed, This link has expired.
| Part | Rule or fact |
| --- | --- |
| "Check your email": same reply whether or not the email has an account | Y-072 (don't reveal accounts) |
| "The link works for 1 hour, once" and the expired page | Y-094; lib/auth.ts resetPasswordTokenExpiresIn 60 * 60 |
| Password rule up front, Show password | Y-071 |
| "We’ve emailed you to confirm. If you didn’t make this change, contact us" | lib/auth.ts onPasswordReset sends passwordChangedEmail; R-058 |
| The one-time token removed from the address bar | Unchanged behaviour |
Tested with fetch intercepted (no real account): empty email error, "Check your email" state, no token goes to the
expired state, a rejected token goes to the expired state, the token is removed from the address.
Runner: H1 and main-button counts only include what's shown (pages with steps keep other steps hidden).
Checks at 390 and 1440: pass except I-036, L-018.

## Account home (draft: /draft/account)
Order from Y-073: the person's own things first, settings last. Nothing from the old page (no time-of-day greeting,
no "Handy for your home" or check-in blocks, no example cards).
| Part | Rule or fact |
| --- | --- |
| Confirm-your-email notice at the top until confirmed | R-058; unchanged behaviour |
| Saved companies with their result in the site colour code, a one-line summary, Remove | Y-073, C-018 |
| Empty state: one line and "Check a builder" | Y-093 |
| Your latest job and where it stands, linking to jobs and quotes | Y-073; unchanged status wording logic |
| Family helpers: what they can and can't do, up to 3, invites last 14 days | Facts from lib/family-helpers.ts and the API errors |
| Settings: signed-in email, Sign out visible, Delete in a disclosure with password | Y-074, Y-075 |
| "This deletes your account, saved companies, jobs and helpers" | Checked: lib/auth.ts deleteUser.afterDelete removes them |
Tested with made-up data through the browser's network mocking (no real account): name in the heading, summary,
both saved rows with the right colours, job status, confirm-email notice.
Checks at 390 and 1440: pass (only I-036, L-018 excluded as before).
