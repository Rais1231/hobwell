# Run: desktop review, homepage (1 January 2027)

Rais: the site feels much more finished on phones than on laptops and desktops; asked for a desktop review with the
rules. Batch 1: homepage, live, 1440 wide (same at 1920 and 2560 now there is no zoom). Chapters 3, 4, 37, 38, looked
at as a designer (screenshot), not only measured. Scores: impact / confidence / effort (5 = easy).

## Problems
1 Top band forced to full screen height (min-height 100svh): empty space on tall screens, false floor. L-029, L-098,
  DK-055. Fix: fit content on desktop. 5/5/5
2 Top band halves unbalanced: photo much taller than the text, text top-aligned. L-025, L-062. Fix: centre text on the
  photo, crop photo less tall. 4/4/4
3 Header menu floats mid-header, small grey text. L-022, L-073, NNLOW. Fix: right-align beside the button, readable
  size, dark text. 4/4/4
4 Closing section half empty (right 45%). DK-029/092, L-025. Fix: 2 columns, same words. 3/4/5
5 Footer lopsided (Company 10 links vs 3-4). L-071. Fix: split into Company + Help and legal, darker links. 3/5/5
6 Under the 4 checks: right block has a heading, left doesn't. V-009, L-030. Fix: matching heading. 2/4/5
7 "What you'll see": heavy card left, loose paragraphs right. L-025. Fix: align and space the right column. 2/3/4

## Upgrades (sources' positive recommendations)
A Real photo (V-028/029), needs Rais's photo. 4/4/2
B Show the real checks count (built, hidden until high enough; R-047). 3/3/5

Rais: "build all 7". BUILT on branch v0/desktop-review-home: hero fits content from 1024px (tablets keep full height);
text centred on a square photo; menu right-aligned, 17px, text colour (site-wide via shell); closing section 7 + 5
columns; footer "Company" split into "Company" + "Help and legal", 5 columns, links and Cookie settings in text colour
(homepage + shell, same links); "Helping a parent or friend?" as an h4 like "When you pay"; preview heading full row so
card and facts start level. Checked 1440 (screenshot), /help shell page (5 footer columns), 390 (no overflow).
Homepage 4,007px -> 3,562px tall at 1440.
