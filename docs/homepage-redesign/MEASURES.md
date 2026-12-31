# How we'll know the new homepage is better (31 December 2026)

Built from Google's HEART framework (goals, signals, metrics), the GOV.UK Service Standard (measure success, publish a
baseline) and chapter 14 (X-012 to X-014, X-084, X-085, X-098).

## Goal
More homeowners who arrive on the homepage check a builder before they pay, and find the answer useful.

## Measures
| HEART | Signal | Metric | Where it's counted |
| --- | --- | --- | --- |
| Adoption | A visitor starts a check | **Check started** ÷ homepage visits | Vercel Analytics event `Check started` (via: search, suggestion, number, phone, example) |
| Task success | The answer appears | **Check answered** ÷ Check started | event `Check answered`; server table `company_lookup` |
| Happiness | "Was this check useful?" | share answering "Yes, it helped" | `visitor_feedback` (question `check-useful`), event `Check rated` |
| Engagement | Goes on to check the quote | **Quote check started** ÷ Check answered | event `Quote check started` |
| Retention | Asks to watch the company | **Watch requested** ÷ Check answered | event `Watch requested`; table `company_alert` |

Drop-off (X-085): started → answered → rated / quote / watch, read as a funnel in Vercel Analytics.
All events are cookieless and carry no personal data (no names, numbers or emails).

## Baseline (X-013)
From the database, all pages, read 31 December 2026:
- Company checks: 26 since tracking began on 20 December (13 different visitors). Week of 21 Dec: 12 checks,
  5 visitors. Week of 28 Dec (part week): 13 checks, 9 visitors.
- Watch sign-ups (`company_alert`): 0. Feedback answers: 0.

Checked 31 Dec 2026: still 26 checks, 13 visitors, 0 watch sign-ups, 0 feedback answers.

**Vercel Web Analytics is not switched on for this project** (the API says so), so the `Check started` and other
events above are not being counted, and there are no page-visit numbers for the old homepage. The project is on the
Hobby plan: Web Analytics can be switched on free there (Project, Analytics, Enable) and counts page views; custom
events such as `Check started` need Pro. Until then the database counts (checks, watch sign-ups, feedback) are the
measure. Switch it on before launch so there is at least a week of page views to compare.

Originally planned (Rais, in the Vercel dashboard, Analytics, last 30 days): visits to `/`, visits to
`/check` and `/check/*` with `hobwell.co.uk/` as the referrer. That ratio is the old homepage's check-start rate, the
number the new page has to beat. The old homepage has no events, so this page-to-page ratio is the fair comparison.

## When to review (X-098)
After 2 weeks and after 6 weeks live, against the baseline. Numbers are still small (about 2 checks a day), so read
them alongside the 5-homeowner test, not on their own.
