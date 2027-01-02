# Run: get quotes (/brief) design finished (1 January 2027)

Rais: "the design of 'get checked quotes' seems unfinished by a lot". Looked at 1840x1073 (his screen), 1440, 390.
Causes: no navy top band (every other task page has one: V-052, B-045); steps as three grey text links (CJ-046);
one narrow column, Send about 4 screens down, because the one-reading-column rule (site.css "3 One reading column")
flattened the span-7 + span-5 send-panel layout the page was built with (DK-030, DK-039, L-028); the browser's raw
file control; custom menu buttons without a chevron.
Built: band (brief-page.ts), step pills, two columns at >=1024 via #brief-view overrides (send panel as a tinted
card, not sticky: taller than a screen, L-049), styled file button and select-btn chevron site-wide. Dark-band
colour traps caught: current step link text and .is-done given dark-band colours. site.css v104.
Measured: 1440 and 1840: page 5,016 -> 4,186px, Send 3,484 -> 2,607px. Phone unchanged apart from the band.
Found, not built: /jobs (where quotes arrive) and /verify/<number> still on the old design: next rebuilds.

Part 2 (Rais: layout still unfinished): start actions moved into the band (L-064, DK-057, L-028); common jobs as a
full-width grid of job cards with name + typical price (DK-029 collections, L-022); How it works as a numbered
3-step row (V-052). Button 430px from top at 1840. site.css v105. All start buttons, example and job cards tested.
