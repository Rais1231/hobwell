# 24. Experimentation and learning with low traffic

100 rules. Sources: KOHAVI (Kohavi, Tang and Xu, Trustworthy Online Controlled Experiments), CXL (conversion research,
ResearchXL), MILLER (Evan Miller, sample size and peeking), GEORGIEV (Georgi Georgiev, Statistical Methods in Online
A/B Testing), TORRES (Continuous Discovery Habits), NN (qualitative testing), KRUG, HEART, GOV, LEAN (Eric Ries, The
Lean Startup), FITZ (Rob Fitzpatrick, The Mom Test).

## When to test
- X2-001 | A/B tests need thousands of conversions to detect small changes; at low traffic, test with people instead | KOHAVI | R
- X2-002 | Calculate the sample size before starting | MILLER | S
- X2-003 | Minimum detectable effect: know what size of change you could even see | KOHAVI | R
- X2-004 | Below about 1,000 conversions a month, focus on research, not A/B tests | CXL | R
- X2-005 | Big, bold changes are detectable sooner than small tweaks | CXL | R
- X2-006 | Don't test what research already shows is broken: fix it | CXL | R
- X2-007 | Test where the most people are (the hero, the check) | CXL | R
- X2-008 | Test things that matter to the business goal | KOHAVI | R
- X2-009 | One hypothesis per test, written down | KOHAVI | R
- X2-010 | Prioritise by impact, confidence and ease | CXL | R

## Design of experiments
- X2-011 | Randomise by visitor, not by page view | KOHAVI | S
- X2-012 | Keep the split stable for each visitor | KOHAVI | S
- X2-013 | Run full weeks to cover day-of-week effects | KOHAVI | R
- X2-014 | Don't peek and stop early | MILLER | R
- X2-015 | Pre-register the success metric | KOHAVI | R
- X2-016 | Guardrail metrics: what must not get worse (errors, speed, complaints) | KOHAVI | R
- X2-017 | Check sample ratio mismatch | KOHAVI | S
- X2-018 | A/A tests to trust the setup | KOHAVI | R
- X2-019 | Avoid running overlapping tests on the same element | KOHAVI | R
- X2-020 | Account for novelty effects | KOHAVI | R

## Metrics
- X2-021 | An overall evaluation criterion tied to long-term value | KOHAVI | R
- X2-022 | Use task success, not clicks alone | HEART | R
- X2-023 | Watch retention, not just first use | HEART | R
- X2-024 | Track counter-metrics (complaints, unsubscribes) | KOHAVI | R
- X2-025 | Segment carefully; avoid fishing for a winning segment | GEORGIEV | R
- X2-026 | Report confidence intervals, not just p-values | GEORGIEV | R
- X2-027 | Beware vanity metrics | LEAN | R
- X2-028 | Cohort analysis over totals | LEAN | R
- X2-029 | Funnel steps measured consistently | HEART | S
- X2-030 | Instrument before you need the data | KOHAVI | R

## Qualitative learning (the right tool at low traffic)
- X2-031 | 5 users per round find most problems | NN | R
- X2-032 | Test, fix, test again | NN, KRUG | R
- X2-033 | Interview weekly with real customers | TORRES | R
- X2-034 | Ask about past behaviour, not hypothetical futures (The Mom Test) | FITZ | R
- X2-035 | Don't pitch during interviews | FITZ | R
- X2-036 | Five-second tests for headlines | NN | R
- X2-037 | First-click tests for navigation | NN | R
- X2-038 | Session recordings, with consent | CXL | R
- X2-039 | On-page one-question surveys | CXL, GOV | R
- X2-040 | Read support messages for patterns | CXL | R

## Hypotheses
- X2-041 | Base hypotheses on evidence (research, data) | CXL | R
- X2-042 | "Because we saw X, we expect Y, measured by Z" | CXL | R
- X2-043 | Map assumptions and test the riskiest | TORRES | R
- X2-044 | Opportunity solution tree: outcome, opportunities, solutions, tests | TORRES | R
- X2-045 | Small tests of assumptions before building | TORRES | R
- X2-046 | Painted-door tests only if honest and quickly explained | LEAN | R
- X2-047 | Build, measure, learn loops kept short | LEAN | R
- X2-048 | Kill ideas that don't work | LEAN | R
- X2-049 | Record what you learned, win or lose | KOHAVI | R
- X2-050 | Share learning with the whole team | KOHAVI | R

## Trustworthiness
- X2-051 | Twyman's law: surprising results are usually errors | KOHAVI | R
- X2-052 | Check data quality before analysis | KOHAVI | R
- X2-053 | Bots inflate numbers; filter them | KOHAVI | S
- X2-054 | Beware regression to the mean | KOHAVI | R
- X2-055 | Seasonality affects results | KOHAVI | R
- X2-056 | Replicate important wins | KOHAVI | R
- X2-057 | Don't over-interpret small numbers | GEORGIEV | R
- X2-058 | Don't change a test mid-flight | KOHAVI | R
- X2-059 | Document every test | KOHAVI | R
- X2-060 | An experiment review before launch | KOHAVI | R

## Ethics
- X2-061 | Don't test deceptive variants | CMA | R
- X2-062 | Don't test things that could harm users (hiding a serious result) | KOHAVI | R
- X2-063 | Privacy-safe assignment and analytics | ICO | R
- X2-064 | Disclose testing in the privacy notice | ICO | R
- X2-065 | Equal accessibility in every variant | WCAG | R
- X2-066 | No price discrimination tests without legal review | CMA | R
- X2-067 | Stop tests that cause complaints | KOHAVI | R
- X2-068 | Inform users if a test changes something they rely on | KOHAVI | R
- X2-069 | Respect consent choices in assignment | ICO | R
- X2-070 | Keep tests short-lived | KOHAVI | R

## Process
- X2-071 | A backlog of ideas with evidence | CXL | R
- X2-072 | A regular review rhythm (fortnightly) | TORRES | R
- X2-073 | One owner per test | KOHAVI | R
- X2-074 | A shared dashboard | HEART | R
- X2-075 | Annotations for releases | AHREFS | R
- X2-076 | Rollback any variant quickly | KOHAVI | R
- X2-077 | Feature flags for safe releases | KOHAVI | R
- X2-078 | Holdouts to measure long-term effects | KOHAVI | R
- X2-079 | Learn from qualitative before quantitative | CXL | R
- X2-080 | Combine both before deciding | CXL | R

## For Hobwell's size now
- X2-081 | With about 2 checks a day, don't A/B test the homepage yet | KOHAVI, CXL | R
- X2-082 | Use the 5-homeowner test for headlines | NN | R
- X2-083 | Compare before vs after with the baseline, and say it's not a controlled test | KOHAVI | R
- X2-084 | Use the "was this useful?" answers as the leading signal | GOV | R
- X2-085 | Read every free-text note | TORRES | R
- X2-086 | Record what changed and when | KOHAVI | R
- X2-087 | Run tests once there are about 1,000 checks a month | CXL | R
- X2-088 | Test big alternatives (headline, layout), not shades of blue | CXL | R
- X2-089 | Ask homeowners on WhatsApp what they'd want | TORRES | R
- X2-090 | Interview builders too | TORRES | R

## Pitfalls
- X2-091 | Declaring winners too early | MILLER | R
- X2-092 | Testing without a hypothesis | CXL | R
- X2-093 | Optimising a local metric that hurts the business | KOHAVI | R
- X2-094 | Ignoring guardrails | KOHAVI | R
- X2-095 | Copying others' "winning" tests | CXL | R
- X2-096 | Too many variants for the traffic | MILLER | R
- X2-097 | Ending tests on a good day | MILLER | R
- X2-098 | Leaving losing variants running | KOHAVI | R
- X2-099 | Not checking for broken variants | KOHAVI | R
- X2-100 | Forgetting the people behind the numbers | TORRES | R
