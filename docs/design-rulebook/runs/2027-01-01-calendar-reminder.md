# Run: come-back reminder, "check again before your next payment" (1 January 2027)

Angle 4 of runs/2027-01-01-growth-basics.md. Retention research: people come back when their goal returns, through
timely triggers tied to their own situation. For Hobwell the goal returns at the next stage payment, when the
company's record may have changed. Branch v0/calendar-reminder, from main (44b14d0).

## Choice: calendar, not email (for now)
Email reminders mean storing an email and a date, which needs consent and the privacy page, still waiting on
Rais's legal answers. A calendar reminder stores nothing: it goes into the homeowner's own calendar with a link
back to the check. Email reminders (guarantee ending, yearly boiler service) can follow once privacy is answered.

## Built
- On every company check, after "Watch this company": "Paying in stages? Add a reminder to check again." A date
  (default two weeks ahead; today to about two years), "Add to my calendar" (.ics) and a Google Calendar link.
  Event: 9am local, "Check <company> again before paying", with the check link (utm_source=calendar).
- app/api/calendar/route.ts: builds the .ics from the query (iPhones won't open one made in the browser). Validates
  the company number and a real date up to two years ahead; the name is stripped of control characters, escaped
  and shortened, so it can't add lines or events. Nothing is stored; no-store, noindex.
- Event "Reminder added" (calendar or google).

## Checks
Types pass. Valid request: correct file and headers. Refused (400): bad number, 30 February, over two years ahead,
wrong format. A name with line breaks and calendar keywords stays one escaped line, one event. Page: default date,
changing the date updates both links, the file downloads. Runner scripts at 7 sizes on a company check: no fails
(the Google Calendar link's tap area was enlarged with link-tap). No console errors.
