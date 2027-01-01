# 35. Spotting confusing user journeys (100 rules)

Asked for by Rais, 1 Jan 2027: "100 rules for spotting confusing user journeys". Written as tests: each rule is a
sign of confusion to look for, or a way to find it. Read on 1 Jan 2027: Nielsen Norman Group, "Journey Mapping 101"
(November 2026, including AI agents acting for people); Microsoft Clarity's behaviour signals (rage clicks, dead
clicks, quick backs, excessive scrolling); GOV.UK Service Manual, "Structuring forms"; Lou Downe, Good Services.
With NN/g heuristics, Krug, Norman and Baymard. Source codes in `00-sources.md`. The positive side is chapter 36.

## Part 1. How to find confusion

- CJ-001 | Map one actor and one scenario at a time: a homeowner checking a builder is a different journey from a trade joining | NNJOURNEY | R
- CJ-002 | Follow the whole journey, from the first search to after the goal is met, not just the pages you own | NNJOURNEY, DOWNE | R
- CJ-003 | Record actions, thoughts and feelings at each phase; confusion shows as a dip in feeling | NNJOURNEY | R
- CJ-004 | Base the map on research; mark assumptions clearly as assumptions | NNJOURNEY | R
- CJ-005 | Watch five real people try the main task; most problems show up in the first five | NN, KRUG | R
- CJ-006 | Ask them to think aloud; hesitation and "I expected…" mark the confusing spots | NN, KRUG | R
- CJ-007 | Give tasks, not instructions ("you've had a quote; check the builder"), so you don't lead them | NN | R
- CJ-008 | Test on a phone first: most visitors are on one | NN, GOV | R
- CJ-009 | Include people with low confidence online, older people and people using assistive technology | GOV, WCAG | R
- CJ-010 | Walk every journey yourself at the start of each release, as a first-time visitor | NN, KRUG | R
- CJ-011 | Read support messages and WhatsApp questions: each question is a journey that didn't answer itself | NNJOURNEY, DOWNE | R
- CJ-012 | Read the free-text answers in feedback ("It didn't answer my question") | NNJOURNEY | R
- CJ-013 | Use AI to group feedback by journey phase, then check its findings against the real quotes | NNJOURNEY | R
- CJ-014 | Walk the journey an AI assistant would take for someone (the MCP tools, the public pages) | NNJOURNEY | R
- CJ-015 | Keep a list of found confusions, with the page, the evidence and who fixes it | NNJOURNEY | R

## Part 2. Signals in the data

- CJ-016 | Rage clicks: repeated clicks in one spot mean people expect something to respond | CLARITY | S
- CJ-017 | Dead clicks: clicks with no response mean something looks clickable but isn't, or is broken or slow | CLARITY | S
- CJ-018 | Quick backs: leaving a page and coming straight back means the link didn't lead where they expected | CLARITY | S
- CJ-019 | Excessive scrolling: scrolling up and down hunting suggests the answer isn't where they look | CLARITY | S
- CJ-020 | Errors after a click: a script error straight after a click is a broken step | CLARITY | S
- CJ-021 | A funnel step with a big drop shows where the journey loses people | CLARITY, NN | S
- CJ-022 | Many people going back a step, or round in a loop, signals a confusing choice | NN | S
- CJ-023 | Searches on the site for something already on the page mean it isn't visible enough | NN | S
- CJ-024 | Searches that return nothing show missing content or mismatched words | NN | S
- CJ-025 | Form fields with many corrections or errors are confusing questions | GOVFORM, BAY | S
- CJ-026 | Long times on simple pages suggest people are stuck | NN | S
- CJ-027 | Many people starting again from the homepage mid-task are lost | NN | S
- CJ-028 | Pages with traffic but almost no interaction may be dead ends | CLARITY | S
- CJ-029 | A high share of "Not sure what it means" on a result is confusing wording | NN | S
- CJ-030 | Compare phones and computers: a drop only on phones is a layout or tap problem | NN, CLARITY | S

## Part 3. Signs on the page

- CJ-031 | A visitor can't say in five seconds what the page is for | NN, KRUG | R
- CJ-032 | The page doesn't match the promise of the link or ad that led there | NN, LAWS | R
- CJ-033 | There's more than one equally loud "next" action | NN, KRUG | R
- CJ-034 | Words the visitor wouldn't use (internal names, legal or trade jargon) | NN, DOWNE | R
- CJ-035 | The same thing has different names on different pages | NN, DOWNE | R
- CJ-036 | The page assumes knowledge the visitor doesn't have | DOWNE | R
- CJ-037 | Important information is hidden in accordions, tabs or small print | NN | R
- CJ-038 | Something looks clickable but isn't (underlined text, card styling, icons) | NN, CLARITY | R
- CJ-039 | Something is clickable but doesn't look it | NN, NORMAN | R
- CJ-040 | The page shows the organisation's structure instead of the visitor's task | DOWNE | R
- CJ-041 | Long blocks of text before the answer | NN, GOV | R
- CJ-042 | Too many choices at once with no guidance on which to pick | LAWS, NN | R
- CJ-043 | A number, label or status with no explanation of what it means | NN | R
- CJ-044 | A result with no "so what": the visitor doesn't know what to do with it | NN, DOWNE | R
- CJ-045 | Warnings and good news look the same | NN, WCAG | R
- CJ-046 | Nothing says where the visitor is in a multi-step journey | NN, GOV | R
- CJ-047 | The back button loses their answers or breaks the page | NN, GOV | R
- CJ-048 | Pop-ups, banners or prompts interrupt the task | NN | R
- CJ-049 | Loading without any sign that something is happening | NN, NORMAN | R
- CJ-050 | The page differs between phone and computer in ways that change the task | NN | R

## Part 4. Signs in forms

- CJ-051 | A question nobody can say why it's needed (no question protocol) | GOVFORM | R
- CJ-052 | Questions that don't apply to this person, with no branching | GOVFORM | R
- CJ-053 | Eligibility discovered late: people find out at the end they can't use the service | GOVFORM | R
- CJ-054 | Several unrelated questions on one page | GOVFORM | R
- CJ-055 | Questions and statements mixed as page titles, breaking the rhythm | GOVFORM | R
- CJ-056 | Placeholders used as labels; hints that disappear | GOV, NN | S
- CJ-057 | Errors that blame, or don't say how to fix | GOV, NN | R
- CJ-058 | An error appears far from the field it's about | GOV, BAY | R
- CJ-059 | Required information asked for twice | DOWNE, BAY | R
- CJ-060 | Formats forced on people (no spaces in a phone number or postcode) | GOV, BAY | R
- CJ-061 | An account demanded before any value is shown | BAY, NN | R
- CJ-062 | A long form with no save or no sense of how much is left | GOV, BAY | R
- CJ-063 | A submit button that doesn't say what happens ("Continue" that actually pays) | GOV, CCR | R
- CJ-064 | No check-your-answers step before something important is sent | GOV | R
- CJ-065 | After submitting, no confirmation of what happened and what happens next | GOV, DOWNE | R

## Part 5. Signs between steps

- CJ-066 | A dead end: a page with no way forward for someone who isn't eligible or didn't find the answer | DOWNE | R
- CJ-067 | A loop: following links brings people back where they started without the answer | NN | R
- CJ-068 | A step that sends people off the site (to a register or a form) and doesn't say what to do there | DOWNE, NN | R
- CJ-069 | Expectations not set: no time, cost or what's needed given at the start | DOWNE | R
- CJ-070 | A decision made with no reason given, and no way to challenge it | DOWNE | R
- CJ-071 | The journey asks for more steps than the outcome needs | DOWNE | R
- CJ-072 | The next step depends on remembering something from an earlier page | NN, LAWS | R
- CJ-073 | Different journeys for the same goal that give different answers | DOWNE | R
- CJ-074 | A promise on one page that a later page breaks (free, then a fee) | DOWNE, DMCC | R
- CJ-075 | No way to reach a person when stuck | DOWNE | R
- CJ-076 | A link opens something unexpected (a download, a new tab, an app) with no warning | NN, WCAG | R
- CJ-077 | A step waits for an email that doesn't say what to do or where it came from | DOWNE, NOTIFY | R
- CJ-078 | Signing in interrupts the task and doesn't return people to where they were | NN, BAY | R
- CJ-079 | The journey works for the common case but strands the unusual one (a sole trader, a closed company) | DOWNE, GOVFORM | R
- CJ-080 | Progress is lost if people leave and come back | GOV, DOWNE | R

## Part 6. Signs across channels and time

- CJ-081 | Emails, WhatsApp and the website use different words for the same thing | DOWNE | R
- CJ-082 | A change made in one place (a phone number) isn't reflected elsewhere | DOWNE | R
- CJ-083 | A message arrives long after the moment it was useful | DOWNE, EAST | R
- CJ-084 | Links in messages land on a generic page instead of the exact step | DOWNE, NOTIFY | R
- CJ-085 | A person can't tell from a message who sent it or why | NOTIFY, ICO | R
- CJ-086 | People who come back weeks later can't pick up where they were | DOWNE, RETAIN | R
- CJ-087 | The other side (a trade receiving a job) sees a journey that contradicts the homeowner's | NNJOURNEY, DOWNE | R
- CJ-088 | Staff-side steps (manual checks) cause delays the visitor isn't told about | NNJOURNEY, DOWNE | R
- CJ-089 | An AI assistant using the service on someone's behalf gets stuck or gives a different answer | NNJOURNEY | R
- CJ-090 | Printed or shared versions (a PDF, a WhatsApp preview) lose the meaning of the page | DOWNE | R

## Part 7. Judging and prioritising

- CJ-091 | Rate each confusion by how many people it affects and how badly | NN | R
- CJ-092 | Fix confusions in the most-used journey and the most important step first | NN, NNJOURNEY | R
- CJ-093 | A confusion that costs money or safety (paying a bad builder) outranks one that costs time | DOWNE | R
- CJ-094 | Look for the cause, not the symptom: a rage click may be a slow page, not a wrong label | CLARITY, NN | R
- CJ-095 | Check one fix at a time and measure the same signal again | NN | R
- CJ-096 | Don't fix by adding explanation text; change the design so it's clear without it | KRUG, NORMAN | R
- CJ-097 | Don't blame users; if several people make the same mistake, the design is wrong | NORMAN, NN | R
- CJ-098 | Give every confusion an owner and a date | NNJOURNEY | R
- CJ-099 | Re-walk the whole journey after fixing, as fixes can move confusion elsewhere | NN | R
- CJ-100 | Repeat the journey check regularly, and after every big change | NNJOURNEY | R

## Hobwell's main journeys to walk (1 Jan 2027)

Not yet walked against this chapter (the next step, one journey per batch, with real people where possible):
1. Homeowner checks a builder: search or homepage → check → result → questions to send → watch or reminder.
2. Homeowner checks a quote: quote checker → price check → questions → compare.
3. Homeowner gets checked quotes: brief → matched trades → choosing → agreement record.
4. Trade joins: /business → sign up → ID and insurance → card → first job → fee.
5. Trade buys a support package: /business → booking → payment → call.
Known signals so far: Vercel Analytics page views only (custom events aren't counted on the Hobby plan), the
"Was this check useful?" answers, the fit question, and support messages.
