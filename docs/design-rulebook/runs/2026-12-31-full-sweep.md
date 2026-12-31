# Run: Full rulebook sweep, every new page at all 7 sizes (31 December 2026)

Pages (23): home, check result (/check/01840419?design=new), check search, quote checker, contact, help, about,
for trades, town (High Wycombe), trade in town (electricians, High Wycombe), guides hub and 4 guides, sign in,
create account, forgotten password, new password, privacy, accessibility, page not found, service down.
Account home was checked at 2 sizes with mocked data (it needs a signed-in user).
Sizes: 360x640, 375x667, 390x844, 844x390, 768x1024, 1440x900, 2560x1462.
Runner: rules.js, type.js, colour.js and layout-audit.js (contrast, tap targets, sideways scrolling).

## First pass: 9 rules flagged
Real problems (2), fixed:
- T-078 headline over 3 lines: home at 360x640 (4 lines at 38px). The smallest headline size is now 36px
  (home-new.css --step-h1), which keeps it to 3 lines on every phone.
- T-078 on a phone held sideways (844x390): the two hero columns were 276px and 488px because a plain "1fr 1fr"
  grid lets the search box's width push the headline column narrow. Now minmax(0, 1fr) twice: equal columns,
  headline 3 lines (site.css).
Runner false alarms (4 rules), runner fixed rather than the pages:
- W-022 Title Case and W-019 weak first word: company names from the register ("Wickes Building Supplies Limited",
  "A Smith Electrical Limited") and the name Hobwell. Company names and Hobwell are now ignored.
- W-030 ampersand: inside a company name ("349 Building & Maintenance Limited"). Company names are ignored.
- L-075 heading gaps: an empty, hidden results heading on the quote checker. Empty headings are skipped.

## Second pass
Every page passes at every size (I-036 and L-018 excluded as before: the title order rule is for the homepage
only, and L-018 is a spacing preference, not a failure).
Still needed before the swap (LAUNCH.md): screen reader tests on real devices, a real phone on 4G for speed,
and the 5-homeowner test.
