# Run: wireframe stage, 31 December 2026

Page: /hobwell/home-new.html (commit db27ffc). Chapters 1, 2, 3, 7, 8 (500 rules). Widths 390, 768, 1440, 1840.

Results: 362 pass, 30 fail (22 distinct problems), 14 open, 85 N/A, 5 later, 4 your call.

## High
- L-074 + I-023: On phones and tablets (under 1024px) the menu disappears and there is no menu button: Get quotes, Prices and For trades can only be reached from the footer
- A-036 + F-097: Search suggestions are chosen on mouse-down, so a slip can't be cancelled; choose on release instead
- W-043: "Check any builder" overclaims: a sole trader with no website or VAT number can't be checked. Say "Check a builder"

## Medium
- W-049: No meta description, so search engines invent the snippet under the link
- A-070: Two search areas, neither labelled, so screen-reader users hear two identical "search" landmarks
- F-017 + F-016: An empty search shows the browser's own pop-up instead of a clear message by the field
- F-061: Suggestions don't highlight the predicted part of each name
- L-034 + L-084: The sample result is a card inside a card; the outer box adds nothing
- W-019 + A-064: "See Wickes’s full check" and "see our own check" start with "See" instead of the keyword
- W-047 + I-011: Two headings run to 9 words: "Then check the price, or ask the right questions" and "No builder yet? Get up to 3 checked quotes."
- I-024: The same destination has two names: "Get quotes" in the menu, "Get checked quotes" on the page
- L-075: The gap under section headings varies: 16, 48, 24, 16 and 24px

## Low
- F-010: Search boxes are plain text fields; type "search" gives phones a Search key and a clear button
- W-060: Three words for the same people: builder, tradespeople, trades
- L-005: Phone side margins are 24px; Material uses 16px, which gives more room to read and type
- L-072: Header is 73px on phones; 56 to 64px saves space on the first screen
- L-080: Nested corners don't match: the search box has 16px corners and 8px padding, so the button inside should have about 6 to 8px, not 12px
- L-062: Two sections split 7/5 (58/42), which reads as almost-halves; GOV.UK uses two-thirds and one-third
- L-028 + L-097: On a phone held sideways (844 by 390) the search starts below the first screen
- I-084: The "In good standing" badge has a button-like outline and could look clickable
- W-048: Page title is 70 characters; the draft suffix "(new homepage, in progress)" goes when it replaces the live page
- L-018 + A-061: Body line height is 26.1px, off the 4px rhythm; fix in step 3 (type) with 26px

## Open
- I-062: Tree test the navigation with real people
- I-063: Card sort the labels with real people
- I-064: Five-second test with a few homeowners
- I-067: Possible false floor: the dark "No builder yet?" band could read as the end, before the last search. Test it
- I-099: Validate the structure with real people before visual design
- W-052: Check Search Console for the words people use to find Hobwell
- W-088: Comprehension test with real readers
- W-097: Internal links all work; Ofcom's site blocks automated checks (403), so confirm that link by hand
- W-098: Needs an update process for claims (e.g. the dated Wickes sample)
- W-099: Needs a named owner and review date
- F-099: Needs analytics once live
- F-100: Test the forms with real people
- A-089: Screen reader test with VoiceOver and NVDA (not available in this workspace)
- A-092: Site-wide accessibility statement: check /help covers it
