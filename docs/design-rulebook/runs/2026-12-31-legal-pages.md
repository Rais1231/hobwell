# Run: Privacy and cookies, and the accessibility statement (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. The old privacy notice was not used: it is out of date (it says accounts
and payments aren't switched on). Every fact below is read from the code.

## Privacy and cookies (draft: /draft/privacy)
Layered (Y-081, ICO): "In short" first, then the detail. Cookie choice can be changed on the page (Y-082), using
site-core.js's existing [data-cookie-settings] button (tested: it reopens the choice).
| Statement | Where it's checked |
| --- | --- |
| Check counts: monthly one-way code, not the IP, deleted after 31 days | lib/db/schema.ts company_lookup |
| Quote checker reads in the browser; feedback sends only the note and which checks fired | public/hobwell/quote-checker.js |
| Watching stores email and company; every email can stop it | lib/db/schema.ts, app/api/company-alerts/unsubscribe |
| Signed in for 60 days after the last visit | lib/auth.ts session.expiresIn, updateAge |
| Deleting removes saved companies, jobs and helpers | lib/auth.ts deleteUser.afterDelete |
| Up to 3 matched trades; they see the postcode district, not contact details until a quote is accepted | lib/matching.ts MAX_MATCHES, lib/credentials.ts outwardCode |
| Job photos deleted 120 days after posting | lib/job-media.ts RETENTION_DAYS |
| Meta Pixel only after Accept; never on private-link pages | public/hobwell/site-core.js |
| Processors: Vercel, Neon, Resend, Stripe; Meta with consent or WhatsApp | env and code |
| Reply to rights requests within a month; complain to the ICO | UK GDPR |

Open, must be confirmed by Rais (and ideally a solicitor) before this replaces /privacy:
1. The lawful basis for each use (likely: contract for accounts and jobs, legitimate interests for anonymous counts
   and security, consent for advertising cookies, legal obligation for tax records).
2. Whether Hobwell is registered with the ICO (data protection fee), and the number to show.
3. How long account and job records are kept after the last use.

## Accessibility statement (draft: /draft/accessibility)
GOV.UK statement format (Y-083) adapted for a private company: no public-sector enforcement paragraph; the Equality
Advisory and Support Service instead. It claims only what was tested today:
- keyboard: skip link first and a visible focus ring on home, quote checker and sign-in
- no sideways scrolling at 320px (400% zoom) and 720px (200%) on 7 redesigned pages
- the runner's contrast, tap target, heading, label and text-size checks on every redesigned page
It says plainly that there's been no screen reader or disabled-user testing yet.
Runner: the layout audit now finds the first section inside an article too.
Checks at 390 and 1440: both pages pass (only I-036, L-018 excluded as before).
