# Run: side-by-side quote compare brought back (1 January 2027)

Found: /quote-compare (2 or 3 quotes side by side) was 301'd into the quote checker at launch, but the compare itself
was never carried over, so the feature was lost. Rais chose: bring it back inside the quote checker (keeps one page
per job, G-037). Sources: TrustMark "get it in writing, compare quotes"; Citizens Advice "get at least 3 quotes".
Branch v0/quote-compare, stacked on v0/tool-pages (#275).

## What came back (every old feature)
Up to 3 quotes, each a PDF read on the device or pasted text; optional job for a fairer price check; per quote:
company standing on the register and whether it's checked on Hobwell, price against the typical range, up to 6
things to ask about, "Ask builder A on WhatsApp" with those questions (and the free-listing invite), "Going with
Quote A?" into the home work agreement; a summary line; "Get 3 more quotes" to /brief with the job. Same server
call (/api/quote-compare, lib/quote-compare.ts, nothing stored, 10 an hour per person).
Code: compareSection in lib/pages/quote-checker.ts (id="compare", after the price check); public/hobwell/compare.js
(the old public/hobwell/quote-compare.js and app/quote-compare/route.ts kept for rollback). /quote-compare now
redirects to /tools/quote-analyser#compare. Hero: third jump link "Compare 2 or 3 quotes".

## Changed on the way
- Status colours: price verdict and company standing use the site's 3 colours (green, amber, red).
- Honest count: "10 things to ask about" listed only 6 on the old page; it now says "The first 6 of 10" and points
  to the single-quote check on the same page for all of them.
- Link texts name their quote (W-020: same words, different places); "Full company check on <name>" (W-019).
- Fixed a bug in my first version (company check link) before it shipped.

## Checks
Types and script syntax pass. Tested for real (public records only, nothing stored): old address redirects to the
section; fewer than 2 quotes message; 2 and 3 quotes (summary, verdicts, company, links, job to /brief, focus to
the result); rate-limit message. Runner scripts at all 7 sizes with 3 quotes showing, and the plain page: no fails,
no console errors.
