# Privacy answers: draft for Rais to confirm (1 January 2027)

Drafted from what the code actually does (lib/db/schema.ts, the deletion jobs and every outside service), applying
rulebook chapter 33. **Nothing here is live.** Tick or correct each line; the new /privacy page is then written
from it. Not legal advice.

## 1. ICO registration
Paid 1 Jan 2027 (tier 1). Number: **(arrives by email within 2 working days)**. Data protection contact: Rais
Latif, Director, hello@hobwell.co.uk. No Data Protection Officer needed (no large-scale monitoring or special data).

## 2. What Hobwell does with data, the lawful basis, and how long it's kept

"In code" = deletion already happens automatically. "Proposed" = needs your OK (and a small deletion job).

| # | Use | Data | Lawful basis | Kept for |
| --- | --- | --- | --- | --- |
| 1 | Homeowner accounts | Name, email, password (hashed), saved companies | Contract | Proposed: while used; deleted 2 years after the last sign-in, with a warning email first |
| 2 | Trade accounts | Business name, phone, trades, areas, settings | Contract | Proposed: while used; deleted 2 years after the last sign-in (payment records kept as row 6) |
| 3 | Checking a trade's ID and insurance | Last 4 characters of the ID number, insurer and policy number, check result and date (checked in code 1 Jan: no document copies are stored by the site) | Contract, and legitimate interests (homeowners' safety) | Proposed: keep while the account exists. If photo ID is seen outside the site (video call, WhatsApp, email), delete any copy once checked |
| 4 | Sending a job and matching it | Job text, postcode, address, phone | Contract (the homeowner asked for quotes) | Proposed: 2 years after the job (for disputes), then deleted |
| 5 | Job photos and videos | Images the homeowner added | Contract | In code: deleted 120 days after the job |
| 6 | Fees, packages and payments | Stripe customer ID, card brand and last 4 digits (never the full card), fees, orders | Contract; legal obligation (tax) | Proposed: 6 years after the end of the financial year (HMRC) |
| 7 | Email alerts (company watch, doorstep, job alerts, reminders) | Email, what to alert about | Consent (confirmed by email) | Until unsubscribe; in code: unconfirmed sign-ups deleted after 7 days |
| 8 | WhatsApp updates | Phone number | Consent (STOP turns it off) | Until STOP, then deleted (proposed) |
| 9 | Reading quote and job photos with AI | The photo or text sent | Contract (the person asked for the check) | Not kept by Hobwell after the answer (confirm AI provider settings: no training, no retention) |
| 10 | Doorstep scam reports | Postcode district, what happened, a one-way code | Recognised legitimate interest (preventing crime) | In code: 90 days |
| 11 | Security and sign-in | Session, IP address, device | Legitimate interests (security); strictly necessary cookies | Proposed: sessions end on sign-out or expiry; IP deleted with the session |
| 12 | Site statistics (Vercel Analytics) | Aggregate page views, no cookies | Legitimate interests; PECR statistics exception | Aggregate only |
| 13 | Meta advertising pixel | Device and page data sent to Meta | Consent (Accept in the banner) | Set by Meta; withdrawn with "Cookie settings" |
| 14 | "Was this useful?" and the fit question | Anonymous answers, scrubbed notes | Not personal data (anonymous) | No limit needed |
| 15 | Reaching new trade companies (letters, postcards, staff notes) | Company name, number, address, public website | Legitimate interests (telling businesses about Hobwell) | Proposed: 2 years, and "no post" honoured forever |
| 16 | Company checks | Companies House records, including directors' names | Legitimate interests (helping people check before paying) | Refreshed from the public register; cached a day |
| 17 | Family helpers | Helper's email | Contract (the account holder's request) | Until removed, or with the account |
| 18 | Support requests and complaints | Messages and replies | Legitimate interests (answering people) | Proposed: 2 years |

## 3. Who receives data (processors), and transfers outside the UK

| Processor | What for | Where | Safeguard to name |
| --- | --- | --- | --- |
| Vercel | Hosting, file storage (photos), statistics, AI Gateway | US and EU | UK extension to the EU-US Data Privacy Framework, or the IDTA / UK addendum in Vercel's terms |
| Neon | Database (all accounts, jobs, trades) | US: AWS us-east-1, Virginia (checked in the connection settings 1 Jan) | Neon's data processing terms with the UK addendum or IDTA; must be named in the notice. Option: move to a UK or EU region later |
| Stripe | Payments | US, EU | Stripe's data processing terms (UK addendum) |
| Resend | Sending email | US | Resend's data processing terms |
| Anthropic (through Vercel AI Gateway) | Reading quote and job photos | US | Provider terms; confirm no training or retention |
| Meta | Advertising pixel (with consent); WhatsApp messages | US | Meta's terms |
| Matched trades | Receiving a job (name and phone only once chosen) | UK | Not a processor: each trade is responsible for what it does with the job; say so |

## 4. New since the 2025 Act
- A complaints route for data protection: hello@hobwell.co.uk (or a form), acknowledged within 30 days.
- Site statistics without consent are allowed, with a simple way to object (the cookie settings).

## 5. What to check yourself
1. Row 3: how is the photo ID check done (video call, WhatsApp, email)? If you keep a copy anywhere, agree to delete it once checked.
2. Rows 1, 2, 4, 15, 18: are the 2-year periods right for you?
3. Answered 1 Jan: the database is in the US (Neon, AWS us-east-1); the notice will say so.
4. AI settings: that inputs aren't used for training or kept (Vercel AI Gateway and Anthropic's API terms).
