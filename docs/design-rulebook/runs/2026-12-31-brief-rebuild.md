# Run: /brief on the new design (31 December 2026)

HANDOVER part C, item 4 (the big one). Branch v0/brief-rebuild on top of v0/design-fixes (#273).
Code: lib/pages/brief-page.ts (the page), public/hobwell/brief.js (its behaviour), app/draft/brief/route.ts,
next.config.mjs ('/brief' -> '/draft/brief'). Rollback: point '/brief' back at '/hobwell/brief.html' (kept).

## Method
Behaviour kept exactly: the old page's 4 scripts (about 950 lines) moved unchanged into brief.js. Only the styling
hooks changed (the Send step's badge, the dropdown options, the job chips, the "anything stopping you?" card), plus
guards for the old page's own header and footer, which the shared shell replaces. Every element id the script uses is
in the new page. One addition: the intro and the job picker hide while the "sent" screen shows (the old page left them
on screen under "Your brief is with Hobwell").
Words: new on the page itself (headings, intro, send panel, sent screen, how it works, editor). Messages written by
the script (errors, toasts, the copied brief text) are unchanged: they are behaviour, and rewriting them is a separate
job (open item).
Evidence (Google UK suggestions, 31 Dec): "how many quotes should I get", "post a job for free uk". Structure:
chapter 28 (form/tool pages), chapter 7 (forms: visible labels, hints outside fields, no placeholders, errors by the
field), chapter 30 (one main action: Send; the extras quieter; three tiers: the job / send / how it works).

## Every feature kept
Starting from: the homepage, town and trade pages' hand-off (sessionStorage job), ?service=, ?job=, ?postcode=,
?start= common jobs, ?via= pass-this-job-on links, ?for= a requested business, the saved draft in this tab.
The brief: service, title, place, timing, job, scope, access, still to be agreed; edit dialog with type-of-work and
timing pickers; "Write it from a photo" (/api/brief-photo); review checklist with progress; fee estimate.
Sending: photos and videos (/api/briefs/media), putting-right-someone-else's-work flag, business-support opt-in,
phone with WhatsApp opt-in, address, account creation on the page (/api/auth/sign-up/email, honeypot, form timing),
bot protection (shared shell), conversions (/api/conversions/registration, Meta only with consent), WhatsApp updates.
Keeping it: copy (with the copy-dialog fallback), share by email, download text file, print/PDF.
Sent screen: reference, matched or not, requested business (sent / not qualified), invite a business (WhatsApp, email,
copy link), local Facebook/Nextdoor post, scaffolding neighbour notes, business support, go to your jobs, back to brief.
"Anything stopping you?" question (/api/feedback). How it works; questions to ask before agreeing.

## Corrected (told to Rais)
- The old page said "Paying through Hobwell is optional and free: your money is held safely until you confirm the job
  is done". Hobwell never holds or moves money (lib/bank-check.ts, lib/pages/pay.ts; homepage "Do you hold my money?
  Never."). Removed; the true version stands: "Hobwell never holds your money. You pay the professional directly."
- "Scaffolding often costs £800 to £2,000": no source. The neighbour-notes feature stays; the figure is gone.

## Checks
Types pass. Tested in the browser (server calls mocked, nothing real created): hand-off from /plumbers/high-wycombe
(job, postcode, trade, fee estimate); editor open, type-of-work picker, save; 3 review checks and progress; questions
toggle; copy fallback dialog and toast; signed-in send (reference, unmatched: invite box and group post); new visitor
(phone missing -> message and focus; account created and sent; 2 matched); back to my brief. No console errors.
All 4 runner scripts at 7 sizes on /brief and the homepage: no fails.

## Open
- DONE same day: the script's own messages rewritten (40 strings: photo reading, account and send errors, toasts,
  referral notes, the group and street posts, the review prompt). GOV.UK error pattern (say what to do, no "please"),
  chapter 11 plain words, numerals. They now name the new page's labels ("Edit the job", "Send to Hobwell"; the old ones
  said "Edit details", "Submit", and "the quick check below", which is no longer below). Kept: analytics event names
  (so figures stay comparable), the example job text and the brief's own wording to tradespeople (the homeowner's
  polite voice), service and timing names (data). Tested: review prompt and Send label; error strings are plain swaps
  (the mocking tool can't return an error status).
- The 2 claims removed above: if Rais wants a scaffolding cost, it needs a linkable source.
