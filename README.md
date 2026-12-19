# Hobwell

Hobwell helps people get home jobs done well: describe the job, get quotes from up to three checked local professionals, and choose on merit. It also offers free company checks against Companies House, and free tools for running a home.

This code is public so anyone can check that Hobwell does what it says, with no hidden "pay to be shown first", and so that if Hobwell ever stopped being honest, someone else could run an honest copy.

## How Hobwell stays honest

- **Fixed, public matching rules.** [docs/how-matching-works.md](docs/how-matching-works.md) explains who gets a brief and why, line by line, with links to the code. Paying more never changes who is matched.
- **It never holds job money.** Customers pay professionals directly. Hobwell's only income from a job is a flat match fee the professional pays, with the fee table published in the code (`lib/match-fees.ts`).
- **Blind quotes.** Customers compare price, checked credentials and track record without names or branding, until they choose.
- **Customers stay with the professional.** Once a job goes ahead, that customer is theirs to rebook directly, with no fee and no lock-in.
- **Your data is yours.** Anyone can export everything Hobwell holds about them, or delete their account, in one click.
- **Open data.** Professionals can opt in to an open feed (`/api/open/v1/trades`) that other directories can mirror. See [docs/open-standard.md](docs/open-standard.md).

## Running it

You need Node.js 20 or newer, pnpm, and a Postgres database (the live site uses Neon).

```bash
pnpm install
pnpm hobwell:assets   # builds the stylesheet and icon bundle for the pages in public/hobwell
pnpm dev              # http://localhost:3000
```

Environment variables (put them in `.env.local`):

| Name | What it's for |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `BETTER_AUTH_SECRET` | Signs sessions. Generate with `openssl rand -base64 32` |
| `COMPANIES_HOUSE_API_KEY` | Free key from the Companies House developer hub, for company checks |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Charging match fees to professionals (test keys work) |
| `RESEND_API_KEY`, `RESEND_EMAIL_DOMAIN` | Sending emails |
| `CRON_SECRET` | Protects the daily job that sends follow-ups and reminders |
| `HOBWELL_STAFF_EMAILS` | Comma-separated emails allowed to review credentials |

## Where things are

- `public/hobwell/*.html`: the pages (plain HTML with Tailwind classes)
- `lib/matching.ts`: briefs, matching, quotes and choosing
- `lib/match-fees.ts`: the fee table and charging
- `lib/reminders.ts`: check-in lists and email nudges
- `lib/open-standard.ts`: the open data feed and its schema
- `lib/check/`: company checks from Companies House
- `app/api/`: the server routes

## Licence

The code is licensed under the [GNU Affero General Public License v3.0](LICENSE). You may copy, change and run it, including as a website, as long as you publish your own changes under the same licence. That way an honest copy stays honest.

The name "Hobwell", the logo and the hobwell.co.uk domain are not covered by the licence. If you run your own version, please give it your own name.

Data in the open feed is published under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Reporting a problem

See [SECURITY.md](SECURITY.md) for security issues. For anything else, open an issue or email hello@hobwell.co.uk.
