# Run: batch 8, sign-in, sign-up, password and account pages (1 January 2027)

HANDOVER C2, batch 8: /sign-in, /sign-up (homeowner and ?as=trade), /forgot-password, /reset-password, /account
(signed out and signed in). Both lenses. No real account was created: auth requests were replaced in the page, and
the signed-in account page was fed made-up data through agent-browser network routes (removed afterwards).
Branch v0/account-pages-full-check, stacked on v0/guides-full-check (#291).

## How it was checked
4 runner scripts at 7 sizes on all 6 pages and on the signed-in account page. Forms against chapters 7 and 27:
labels, autocomplete, password rules, show password, error wording, and whether any reply reveals that an account
exists.

## Pass
- All 6 pages noindex, nofollow.
- Labels on every field; autocomplete email, current-password, new-password, name, organization (F-011, F-094).
- Passwords: at least 8 characters with "A short phrase is easiest to remember" (NCSC), no complexity rules;
  breached passwords refused (PASSWORD_COMPROMISED); paste allowed.
- "Show password" toggles the field, renames itself "Hide password" and sets aria-pressed.
- No account enumeration (Z-023, Z-077): sign-in "That email and password don't match"; sign-up "We couldn't create
  an account with those details. If you already have one, sign in instead"; reset "If <email> has a Hobwell
  account, we've sent it a link".
- Empty sign-in: "Error: Enter an email address, like name@example.com." and focus on the email field.
- Signed out, /account sends people to sign in and back. Signed in: name in the heading, "2 saved companies. One
  needs questions before you pay.", saved rows with verdicts, latest job. The staff link shows only when
  /api/admin/credentials says so, and the server refuses others (401 signed out, 403 not staff).

## Problems found and fixed
1. Tap target: the staff dashboard link was inline and small; now a full-size link.
Runner fix (false alarm): the spacing check flagged the sign-up bot trap (aria-hidden, off screen, tabindex -1);
layout-audit.js now skips anything inside aria-hidden.

## Positive recommendations, scored (impact x confidence / effort)
| # | Candidate | Sources | I | C | E | Score |
|---|---|---|---|---|---|---|
| 1 | "Watch" on each saved company: an email if its record changes | A-047, A-063, K-074, R-026 | 4 | 3 | 1 | 12 |
Built: each saved row links to /check/<number>#watch, the company page's own watch form (screen readers hear
"Watch <company> for changes"). account-new.js?v=2.

## Checks
Types pass. Runner scripts at 7 sizes: no fails on any page, signed in or out. No console errors.
