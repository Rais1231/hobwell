# Run: walking the "a trade joins" journey (1 January 2027)

Journey 4 of 5 from chapter 35. First journey walked on BOTH a phone (390px) and a computer (1440px) at every step
(Rais asked; journeys 1 to 3 were walked on a phone, with the computer covered only by the runner scripts; a
computer pass of those is still owed). /business → Join Hobwell → sign-up as a trade → /trade (ID, insurance,
card). Sign-up, trade account, support payment, verification email and Stripe were blocked or faked; nothing real
was created. Branch v0/journey-trade-joins (stacked on #305).

## What already works (chapter 36)
- /business: a clear promise, the founding offer with places left, one main button, "Already joined? Sign in",
  and "Joining takes 3 steps" with what each needs and "Nothing is charged until a homeowner chooses you"
  (GJ-002, GJ-003, GJ-013). Good on phone and computer.
- Sign-up arrives with "A trade business" chosen, asks only 5 things, and an empty submit shows the error by the
  first field and focuses it (GJ-017, GJ-040).
- /trade has a recovery form ("Set up your trade dashboard") for a signed-in user without a trade profile.

## Found
1. **The trade dashboard is still on the OLD design (CJ-081, GJ-034; trust).** /trade (public/hobwell/trade.html,
   2,337 lines: ID, insurance, card, jobs, quotes, invoices, badge…) was missed in the rebuild. A trade goes from
   the new /business and sign-up into a visibly different site (old header, menus, fonts, footer) exactly when
   handing over ID and insurance. NOT changed here: a full rebuild with every feature kept is its own piece of
   work; asked Rais. The HANDOVER's "whole site is new design except /privacy" was wrong.
2. **No sense of the 3 steps after leaving /business (GJ-026).** Fixed: the sign-up note for trades now reads
   "Step 1 of 3: your business. Next, your ID and insurance for us to check, then a card. Free to join: you pay a
   fee only when a homeowner chooses your quote." (public/hobwell/auth-new.js).
3. **A silent failure (GJ-085).** If the account was created but the business details didn't save, the trade was
   sent to the general destination (a homeowner page) with no word. Fixed: they now go to /trade, whose setup
   form asks for the two details again.

## Not walked yet (needs the dashboard rebuild or a safe test account)
Steps 2 and 3 inside /trade (ID, insurance, card), the first job and the fee. Faking all ~15 dashboard data calls
accurately is as big as the rebuild; a real test trade would put a fake business into live counts (never).
Best done during the /trade rebuild, with mock data, on phone and computer.

## Checks
Syntax and types pass; script version updated. Step note checked on phone and computer. Failure path: sign-up
faked as successful with the trade details save blocked → /trade (then sign-in, as the test has no real session).
Test blocks removed.
