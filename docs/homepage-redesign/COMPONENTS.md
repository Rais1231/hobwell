# The homepage's parts and words, for reuse on other pages (31 December 2026)

Chapter 14: X-035 (document components, Atomic Design, GOV.UK Design System) and X-029 (word list, GOV.UK style
guide). Tokens live in `public/hobwell/home-new.css`; components in the `<style>` of `public/hobwell/home-new.html`.

## Tokens (never raw colours in components)
- Colour roles: `--surface-page / -subtle / -raised / -dark`, `--text / -muted / -on-dark / -on-dark-muted`,
  `--border-subtle / -control`, `--link`, `--action / -hover / -pressed`, `--on-action`, `--focus`, status
  `--ok-*`, `--ask-*`, `--serious-*`, `--info-*`, `--error`. Meaning: blue = press this, green = fine, amber = ask
  first, red = serious, neutral = everything else.
- Type: `--step-small / body / lead / h3 / h2 / h1` (fluid), weights `--weight-regular` 400 and `--weight-strong` 600,
  Atkinson Hyperlegible Next. Spacing: `--s-1` 8 to `--s-8` 64 (8px steps).

## Components (all states designed: hover, focus 3px outline, pressed, error, loading, empty)
| Component | Class | Use it for |
| --- | --- | --- |
| Main button | `.btn.btn-main` | The one main action on a screen (solid blue) |
| Secondary button | `.btn.btn-secondary` (`.btn-sm` smaller) | Other actions (blue outline) |
| Link | `.link`, `.link-block` | Moving to a page; always underlined |
| Search with suggestions | `.search` + `[data-suggest]` | Company search; choose on release, arrows, Escape |
| Field with hint and error | `.field`, `.hint`, `.error` | Every form field (GOV.UK pattern: error says what to do) |
| Answer card | `.answer-card` | A check result: status tag, rows, next step, watch, feedback |
| Status tag | `.badge` (+ status class) | Fine / Ask first / Serious / New: tint + same-hue text + dot |
| Route of steps | `.checks` / `.step` / `.num` | A sequence; `.is-done` turns a step green with "Done" |
| Card | `.card` | Grouped content on the subtle band |
| Question and answer | `.qa` (dl) | Objections in the reader's words |
| Photo with caption | `figure.hero-photo` | One informative photo per screen; caption explains it |
| Cookie choice | `.consent` (site-core.js) | Equal Accept and Reject; slim so it never hides the search |

## Word list (one word per idea: P-096)
| Use | Not |
| --- | --- |
| builder (homeowner pages); tradesperson only when it's not building work | trader, contractor, tradie |
| check (verb and noun) | verify, vet, scan, audit |
| official record | data, report, profile |
| company | business (when it's the registered company) |
| quote | estimate, proposal |
| deposit | down payment, upfront fee |
| trading | active (in headings); "active" only when quoting the register |
| banned director | disqualified director (explain once if needed) |
| Fine / Ask first / Serious | Pass / Warning / Fail |
| sign in | log in, login |
| never more than a day old | live, real-time |
