# 22. Showing the record: data display and visualisation

100 rules. Sources: TUFTE (Edward Tufte, The Visual Display of Quantitative Information), FEW (Stephen Few, Show Me
the Numbers, Information Dashboard Design), FT (Financial Times Visual Vocabulary), CAIRO (Alberto Cairo, How Charts
Lie, The Truthful Art), DW (Datawrapper Academy), GOVCHART (GOV.UK Analysis Function: data visualisation guidance),
CLEVELAND (Cleveland and McGill, graphical perception), WCAG, NN, GOV.

## Purpose
- D-001 | Show the data only if it helps a decision | FEW | R
- D-002 | Know the one question each display answers | FEW, GOVCHART | R
- D-003 | Lead with the conclusion in words, then the evidence | GOVCHART | R
- D-004 | A table when people look up values; a chart when they compare shapes | FEW | R
- D-005 | A single number with context beats a chart for one value | FEW | R
- D-006 | Choose the chart by the relationship: change over time, ranking, part-to-whole | FT | R
- D-007 | Time goes left to right | FT | R
- D-008 | Timelines for events (filings, changes, petitions) | FT | R
- D-009 | Don't chart what words say better | GOVCHART | R
- D-010 | Fewer, clearer displays over many | FEW | R

## Truthfulness
- D-011 | Bars start at zero | CAIRO, TUFTE | S
- D-012 | Same scale when comparing | CAIRO | R
- D-013 | Show uncertainty and gaps honestly | CAIRO | R
- D-014 | Say where the data comes from and when | GOVCHART | S
- D-015 | Don't cherry-pick the period | CAIRO | R
- D-016 | Don't imply cause from correlation | CAIRO | R
- D-017 | Lie factor near 1: visual size matches the number | TUFTE | R
- D-018 | Say what's missing ("accounts not yet due") | CAIRO | R
- D-019 | Explain unusual terms next to the data | GOVCHART | R
- D-020 | Avoid 3D and decoration that distorts | TUFTE | R

## Clarity
- D-021 | Maximise data-ink; remove chartjunk | TUFTE | R
- D-022 | Label directly instead of legends | DW, GOVCHART | R
- D-023 | Titles that state the finding | GOVCHART | R
- D-024 | Highlight the one thing that matters; grey the rest | DW | R
- D-025 | Readable labels: no rotated text | DW | R
- D-026 | Round numbers sensibly | FEW | R
- D-027 | Units on every number | FEW | S
- D-028 | Dates in a clear format (31 December 2026) | GOV | S
- D-029 | Position and length are judged most accurately; area and angle least | CLEVELAND | R
- D-030 | Avoid pie charts beyond 2 or 3 parts | FEW | R

## Tables
- D-031 | Right-align numbers, left-align text | FEW | S
- D-032 | Tabular figures for numbers | BUT | S
- D-033 | Light or no gridlines | FEW | R
- D-034 | Group rows with white space | FEW | R
- D-035 | Headers that say what and in what unit | GOVCHART | S
- D-036 | Sort by what matters most | FEW | R
- D-037 | Status words, not only icons | WCAG | S
- D-038 | Keep tables narrow on phones (stack rows) | NN | R
- D-039 | Caption or heading for every table | WCAG | S
- D-040 | Mark up tables as tables for screen readers | WCAG | S

## Colour in data
- D-041 | Colour has meaning, used consistently (green fine, amber ask, red serious) | FEW, GOVCHART | R
- D-042 | Colourblind-safe palettes | DW, WCAG | S
- D-043 | Never colour alone; add labels or patterns | WCAG | S
- D-044 | Muted colours by default; strong colour to highlight | FEW | R
- D-045 | Sequential colours for ordered data | DW | R
- D-046 | Diverging colours only around a meaningful midpoint | DW | R
- D-047 | Contrast 3:1 for chart elements | WCAG | S
- D-048 | No rainbow scales | DW | R
- D-049 | Same colours across all displays | GOVCHART | R
- D-050 | Grey for "no data" | DW | R

## Small multiples and summaries
- D-051 | Small multiples to compare many items | TUFTE | R
- D-052 | Sparklines for trends inside text and tables | TUFTE | R
- D-053 | A summary row before details | FEW | R
- D-054 | Progressive disclosure: summary, then the full record | NN | R
- D-055 | Compare to a typical value (the median) | FEW | R
- D-056 | Show the latest value prominently | FEW | R
- D-057 | Keep context: what's normal for this kind of company | FEW | R
- D-058 | Use words for small counts ("twice in 5 years") | GOVCHART | R
- D-059 | Ranges, not false precision | CAIRO | R
- D-060 | Benchmarks from named sources | CAIRO | R

## Interaction
- D-061 | Interaction only when it answers a real follow-up question | DW | R
- D-062 | Static first; works without hover | NN | R
- D-063 | Tooltips accessible by keyboard and touch | WCAG | R
- D-064 | Don't hide key numbers behind interaction | DW | R
- D-065 | Downloadable data where useful | GOVCHART | R
- D-066 | Permalinks to a specific view | DW | R
- D-067 | Fast: no heavy chart library for one chart | VITALS | R
- D-068 | Responsive charts redraw, not shrink | DW | R
- D-069 | Animations only to show change | MAT | R
- D-070 | Respect reduced motion | WCAG | S

## Accessibility
- D-071 | Text alternative summarising the chart | GOVCHART, WCAG | S
- D-072 | The data available as a table | GOVCHART | R
- D-073 | Charts readable at 200% zoom | WCAG | R
- D-074 | Don't rely on fine detail | WCAG | R
- D-075 | Descriptive titles for screen readers | WCAG | S
- D-076 | Patterns or labels for colour-blind users | WCAG | R
- D-077 | Enough size for touch targets on interactive charts | WCAG | S
- D-078 | Plain-language summaries for all readers | GOV | R
- D-079 | Test with a screen reader | WCAG | R
- D-080 | Avoid images of charts without text | WCAG | S

## Company records specifically
- D-081 | Show filing history as a timeline with due and filed dates | FT, FEW | R
- D-082 | Mark late filings clearly, with how late | FEW | R
- D-083 | Show director appointments and resignations over time | FT | R
- D-084 | Show company age prominently (newly formed vs established) | FEW | R
- D-085 | Link each event to the official source | STAN | R
- D-086 | Explain gaps (dormant periods) | CAIRO | R
- D-087 | Show status changes (active, proposal to strike off) with dates | FT | R
- D-088 | Use the same status words as the check | GOV | R
- D-089 | Say what the record can't show | CAIRO, STAN | R
- D-090 | Compare to typical companies only with real benchmarks | CAIRO | R

## Process
- D-091 | Sketch on paper before building | FEW | R
- D-092 | Test with real users: can they say what it shows? | GOVCHART | R
- D-093 | Check every number against the source | CAIRO | R
- D-094 | Document data definitions | GOVCHART | R
- D-095 | Keep charts updated with the data | GOVCHART | R
- D-096 | One style guide for all charts | GOVCHART | R
- D-097 | Review for honesty, not just looks | CAIRO | R
- D-098 | Prefer simple over impressive | TUFTE | R
- D-099 | Remove anything that doesn't serve the question | TUFTE | R
- D-100 | Label "illustrative" when data isn't real | CMA | S
