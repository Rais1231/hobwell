# How matching works

This is exactly how Hobwell decides who sees a job, what anyone pays, and what customers see. Each rule links to the code that does it, so you can check it for yourself.

## 1. Who gets a brief

When a customer sends a brief, it goes to **up to three** professionals (`MAX_MATCHES` in `lib/matching.ts`). The function is `qualifiedTrades()` in `lib/matching.ts`. A professional is considered only if all of these are true:

1. They offer the service the brief is for, and cover its postcode district (e.g. `HP11`).
2. They have a card on file for the match fee.
3. They have a phone number on their account, and haven't paused new work.
4. They hold every credential the job needs, each **checked by the Hobwell team and not expired**:
   - always: an identity check and public liability insurance (`BASE_CREDENTIALS` in `lib/credentials.ts`)
   - plus whatever the job itself needs, worked out from the brief's words by `requirementsFor()` in `lib/credentials.ts`. For example, gas work needs Gas Safe registration, oil heating needs OFTEC, solid fuel needs HETAS, electrical work needs a competent-person scheme, and heat pumps or air conditioning need F-gas certification.
5. If they trade as a limited company, the Companies House register doesn't show it as dissolved, in liquidation, receivership or administration, in insolvency proceedings or a voluntary arrangement, being struck off, or missing from the register. This is read automatically every day by `checkCompanies()` in `lib/company-watch.ts`, and straight away when a company number is changed. A blocked company also leaves the open directory and its public record goes offline. It comes back on its own as soon as the register shows it active again. Nobody at Hobwell can override this in either direction.

From everyone who qualifies, the brief goes to **whoever has had the fewest briefs in the last 14 days**. Ties are broken at random. That's it.

**What never affects matching:** how much anyone pays, how long they've been on Hobwell, their reviews, their photos or their marketing. There is no paid placement, boost or ranking anywhere in the code.

If nobody qualifies, the brief is marked "still looking". It's retried daily for 14 days (`retryUnmatched()`), and the customer pays nothing.

## 2. What customers see: blind quotes

Before a customer chooses, quotes are **anonymous** (`customerBriefs()` in `lib/matching.ts`). Each shows:

- a label ("Professional A", "B", "C") in a stable random order, not by price
- the price, availability and their message, with the business's name and any contact details masked
- their checked credentials (without registration numbers, which would identify them)
- their track record: of jobs they were chosen for in the last 12 months, how many customers said went ahead ("New to Hobwell" under three)
- an anonymous company summary from Companies House, such as "Limited company · trading 8 years · in good standing"

The business's name, company check and contact details are only sent to the customer's browser after they choose. The email telling a customer a quote has arrived doesn't name the business either.

## 3. What Hobwell charges

Customers pay Hobwell nothing. Professionals pay **one flat match fee when a customer chooses their quote**, by the size of the job (`MATCH_FEE_BANDS` in `lib/match-fees.ts`):

| Job total | Fee |
| --- | --- |
| Under £300 | £9 |
| £300 to £1,499 | £25 |
| £1,500 to £4,999 | £49 |
| £5,000 and over | £95 |

If the customer doesn't reply, the professional can report it between 7 and 30 days after being chosen, and the fee is refunded.

Hobwell **never takes a share of the job** and **never holds the job's money**. The customer pays the professional directly. For big jobs, the free big job agreement (`/tools#agreement`) suggests stage payments through an independent, FCA-authorised escrow service, which Hobwell doesn't earn from.

## 4. After the job

Once a customer says a job went ahead, that customer is the professional's to rebook directly, any time, with no fee. They're listed under **Your customers** on the professional's dashboard, with a CSV download (`tradeCustomers()` in `lib/matching.ts`).

## 5. Your data

Anyone can download everything Hobwell holds about them (`/api/account/export`, built in `lib/export.ts`) or delete their account. When a professional deletes their account, any open quotes are withdrawn, so no customer is left waiting.

## Changing these rules

Any change to these rules is a change to this public code, visible in its history. If a change ever made matching less fair, anyone could see it, and anyone could run the previous version under the [AGPL licence](../LICENSE).
