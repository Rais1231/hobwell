# Run: walking the "get checked quotes" journey (1 January 2027)

Journey 3 of 5 from chapter 35. Walked on a phone (390px) in a brand-new browser session (a true first visit):
/brief → the example brief → a common job → details → send → confirmation. Account creation and the job itself
were blocked or faked in the browser (made-up details, an Ofcom drama number, an example.com email): nothing real
was created or sent. Branch v0/journey-get-quotes (stacked on #303). Video: get-quotes-journey (about 22 seconds).

## What already works (chapter 36)
- Common jobs with typical prices as one-tap starting points; a note after choosing one ("Filled in. Add your
  postcode, check it, then send") (GJ-023, GJ-029).
- The 3 quick checks before sending, and a clear privacy promise (GJ-055, GJ-059).
- The confirmation is excellent: reference, numbered next steps, what trades see and never see, "You pay Hobwell
  nothing", the follow-up, and an invite when nobody covers the area yet (GJ-067, GJ-068, GJ-069).

## Confusions found and fixed
1. **The example job could be sent as a real job (CJ-093, the highest risk).** A first visit opens at step 2 with
   an example brief ("Repair a dripping kitchen tap, HP13 High Wycombe"). Ticking the 3 checks and pressing send
   went straight to creating an account and would have posted the example to real trades. Kept the example (an
   existing feature) and added guards: the page refuses to send it ("This is still the example job. Use Edit the
   job to describe yours, or start from a common job above") before any account is made; the server refuses it too
   (parseBrief in lib/matching.ts, reason 'example-brief'; checked by reading, as the route needs a signed-in user).
2. **A required postcode discovered too late, and labelled optional (CJ-053, CJ-074).** Choosing a common job
   leaves the place as "To be discussed"; the server needs a postcode district, but said so only after the account
   was created. The editor called it "Postcode district or town (optional)", while a town name alone is refused.
   Now: label "Postcode district" with "The first part of your postcode, like HP13. It's how we find professionals
   nearby."; the send checks it first (same test as the server) and opens the editor at the postcode, with an
   error on the field itself.
3. **The confirmation opened part-way down (CJ-046; GJ-037).** On a phone the visitor landed at the bottom half,
   missing "Thanks. Here's what happens next" and the reference. It now starts at the top and takes focus.
4. **"Sent" when nobody received it (CJ-074).** With no match, the badge said "Brief sent" and the list "Sent.",
   beside "No checked professional… covers your area yet". Now "Brief saved" / "Saved." in that case.

## For Rais to decide (not changed: an existing feature)
A first visit opens on step 2, "Your brief, ready to send", with the example filled in. The sources (CJ-032,
CJ-036, GJ-006) favour starting at step 1 with an empty "Describe the job" (or a clearly marked example). Now safe
either way; the choice is his.

## Checks
Syntax and types pass; script version updated. Example refused with no request made; missing postcode caught with
no request made; sending with faked replies shows the confirmation at the top ("Brief sent" with 2 matches,
"Brief saved" with none). Runner scripts at 390 and 1440: no fails. No console errors. Test blocks removed.

## Next journeys
4 A trade joins · 5 A trade buys a support package.

## Decided later the same day: first visits start at step 1 (Rais: "do what the resources and rules recommend")
Following CJ-032, CJ-036 and GJ-006 (start with the visitor's own job, one obvious way to start) together with
GJ-007 (show an example before asking) and CJ-056 (an example must never look like the visitor's own entry):
- A first visit with nothing to go on (no draft, no ?start=, ?job=, referral or "ask this business") opens at
  step 1: heading "Describe your job", step 1 marked current, a "Your job, in your words" panel with one main
  button "Describe your job" and a quiet "See an example brief", then the common jobs. No send form until there's
  a job (GJ-018). No pop-up on arrival (CJ-048).
- The example is kept (existing feature), shown only on request, marked "This is an example brief…" and
  "Brief 001 · example"; it still can't be sent.
- Arrivals with a job (common job, typed text, referral, "ask this business") are unchanged; ?service= alone
  starts at step 1 with the trade chosen.
Checked in fresh sessions: first visit, example, ?start=boiler-service, ?job=…, and writing a job from scratch
(saves and moves to step 2). Layout runner clean; no console errors. Video: brief-step-one.
