# Run: walking the "a trade buys business support" journey (1 January 2027)

Journey 5 of 5 from chapter 35, walked on a phone (390px) AND a computer (1440px) at every step. /business
"Help with the business side" → Book this → booking form → pay (Stripe) → back to /business. The checkout endpoint
was blocked or faked; Stripe was never contacted. Branch v0/journey-support (from main 14a1d16).

## What already works
- Packages: name, fixed price, "one-off, paid when you book", what's included (GJ-057). Admin support is an
  email request, agreed before any charge.
- "Book this" picks the package, scrolls to the form and puts the cursor in "Your name"; the button says the price
  ("Pay £75 securely"); the 14-day start-now acknowledgement is there.
- Server (checked in code): price from the server's own list, never the browser; the webhook confirms the exact
  amount, currency and mode before marking paid; rate limit; trusted origin only. Stripe returns paid and cancelled
  trades to #forms. A failed connection says "Nothing was charged" and re-enables the button.

## Confusions found and fixed (lib/pages/trades-page.ts, public/hobwell/site.css)
1. **Errors out of sight (CJ-058, GJ-040).** An empty submit put the cursor in "Your name" at the top, but the one
   message showed in small grey text at the very bottom of a phone screen. Now each field shows its own error
   beside it, in the error style, and clears when fixed.
2. **"Did it work?" after paying, and an invitation to pay twice (GJ-045, CJ-017).** Back from Stripe, the thanks
   was plain text above the same empty form with "Pay £75 securely". Now a green "Booked and paid" with the
   reference, the form put away, and "Book something else" to bring it back. Cancelled returns get an amber notice.
3. **Site-wide: invalid inputs never turned red.** The general input rule in site.css was more specific than the
   aria-invalid rule, so only text areas showed the red border. Fixed once for every form (site.css v80).

## Checks
Types pass. Phone and computer: empty submit shows 3 errors beside their fields with red borders and focus on the
first; a fixed field clears; paid and cancelled returns as above; "Book something else" reopens the form. No
console errors. Video: support-journey.

## All 5 journeys now walked
Still owed: a computer pass of journeys 1 to 3 (walked on a phone only), and 5 real users (CJ-005).
