# Run: the 6 tool pages on the new design (31 December 2026)

HANDOVER part C. Branch v0/tool-pages on top of v0/brief-rebuild (#274). Site map unchanged: only the kept tools.
Shared wrapper: lib/pages/tool-shell.ts (newToolPage, toolHero): shared shell, breadcrumbs Home / Free tools / tool,
WebApplication markup, and "More free tools" listing only the kept tools. Old wrapper (lib/pages/micro-tools.ts
toolPage) and every old body stay for rollback; each route file names its rollback.

## Method
Behaviour kept exactly: each tool's script moved across with only styling hooks changed (old colour classes, icons
and link style swapped for the site's tokens; lookups by old class names switched to ids). Words: page wording new
(chapter 11/12); sourced facts kept as they were (planning law per register, Consumer Rights Act clauses, the
agreement's clauses, which must match what the private record page /a/<id> shows). Forms per chapter 7: visible
labels, hints above fields instead of examples inside them, errors that say what to do.

## Pages (commits on v0/tool-pages)
- Company alerts (/tools/company-watch) and the quote widget: c3aa09a.
- Complaint letter: 2c7d1f7. Two broken onward links fixed (now GOV.UK and For trades).
- Planning restrictions checker (/tools/listed-building-check): result rows now use the 3 status colours ("Applies
  here", "Check this", "Not found"). Link to the home grants checker removed: that tool redirects to /tools.
  Title keeps "house" (how people search: "is my house listed").
- Building regulations checker: same 14 jobs, questions and answers; visible radio choices instead of hidden-radio
  pills; long answers shown label-above (new .rows--long). Links like /tools/building-regs#boiler still open on the
  job. JOBS and regsCheckerHref unchanged for the guides and trade pages that use them.
- Home work agreement (/tools/builder-contract): new page in lib/pages/tools/agreement.ts with its own copy of the
  preview script; same checks, payment stages, print, copy, logging (/api/agreements) and pre-fill links
  (?business=&price=&deposit=&scope=). The private record page /a/<id> is still the old design (separate item).

## Checks
Types pass. Each tool tested in the browser: complaint letter (both sides, error focus, letter, next steps);
planning check with a real postcode (SL7 1AU, house 13: conservation area, protected trees, listed match, hand-off
to /brief with all 3 notes) and a bad postcode; building regs (#boiler link, question flow, badges, listed note,
reset, hand-off); agreement (pre-fill link, deposit over price blocks printing, 3 stages summing, remove, email
check, logging mocked: nothing real created). All 4 runner scripts at all 7 sizes on the 6 tools, the quote
checker, /tools and /brief: no fails, no console errors.
Fixed on the way: legend default padding, .h4 line height 1.25, tool titles cut to 65 characters, 2 long sentences
split, 2 long paragraphs split, company alerts intro simpler (reading age), "More free tools" descriptions capped.

## Open
- The private agreement record page /a/<id> (and its stage ticks) is still the old design.
- Remaining old-design pages: rules, open, research (4), /check/companies, /jobs-waiting; /quote-compare check.
