# Run: page width (1 January 2027)

Rais: desktop still "zoomed in"; asked for the whole-page maths, for every size beyond mobile, not his screen.
Findings (live, measured): text size and words per first screen equal to or above GOV.UK; my renders match his
browser (from his screenshot: 125px header = 72px, so 1.74 scale, window about 1,434px, content starts 8.3% across
in both). Two whole-page causes: (1) content 1,200px wide = 78-94% of common laptops (1280-1536) vs GOV.UK 960px =
63-75%; (2) a full-width dark block on 64-91% of the first screen (homepage / check a builder) vs about 8% on GOV.UK.
Tested live in the browser: A now, B width 1,020, C light band, D both. Rais chose B (width only).

Built (branch v0/width-1020): --content 1200 -> 972px (+24px margins = 1,020px, L-007, GOV.UK). Content share of
width now 95 / 76 / 68 / 51 / 38% at 1024 / 1280 / 1440 / 1920 / 2560 (GOV.UK 94 / 75 / 67 / 50 / 38%).
Follow-on text fixes at the narrower width (chapter 38): side panels 6 + 6 instead of 7 + 5; homepage "Free for you"
heading and quote full row with the 4 questions 2 across; trade support cards 2 across (min(24rem, 100%) so phones
don't overflow). text.js no longer flags .lead line height (Rais's 1.25 choice). Text check, 10 pages at
1280/1440/1920: narrow lines 2 (was 9 before the follow-on fixes, 2 on live), no new problems; phones no overflow.
Homepage 3,562 -> 3,860px tall at 1440 (narrower content wraps more).
