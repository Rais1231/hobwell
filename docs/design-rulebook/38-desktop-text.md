# 38. Fitting text on laptops and desktops (100 rules)

Asked for by Rais, 1 Jan 2027, after chapter 37: "fitting text and text sizing for websites and alignment,
proportion of text on laptop and desktop". Chapter 37 fixed the page (width, spacing, columns); this chapter is about
the text inside it: how big, how wide, where lines break, how it lines up, and how much of the screen it takes.
Sources read for this chapter (codes in `00-sources.md`): GOV.UK type scale (GOV), US Web Design System typography
(USWDS), Butterick's Practical Typography on point size, line length, headings and centred text (BUT), Bringhurst
(BRING), Material 3 "Applying type" (MAT), IBM Carbon typography (CARBON), Laura Franz, "Size Matters: Balancing Line
Length and Font Size" (SMASH), Baymard "Readability: the optimal line length" (BAY), Chrome's text-wrap guidance
(WRAP), Utopia fluid type (UTOPIA), NN/g content dispersion (NNDISP) and WCAG 2.2 (1.4.4, 1.4.8, 1.4.12).
Chapter 5 (type) still applies; where a rule repeats it here, it is because desktop is where it most often fails.

## Part 1. Text size on a computer

- TX-001 | Body text on screens: 15 to 25px; choose by eye for the font, not by number alone | BUT | S
- TX-002 | Body text at least 16px effective size for anything people read | USWDS | S
- TX-003 | GOV.UK's tested desktop sizes are a safe reference: body 19px, lead 24px, headings 24, 36 and 48px | GOV | R
- TX-004 | Keep body text about the same size on laptops as on phones; readers sit further from a laptop, not much further | SMASH, GOV | R
- TX-005 | Don't enlarge text to fill a wide screen; too-big type breaks the horizontal reading rhythm and people skim the left edge | SMASH | R
- TX-006 | On large screens narrow the column instead of growing the font | SMASH | R
- TX-007 | Enlarged text across a page is a cause of content dispersion and lower trust on desktop | NNDISP | R
- TX-008 | Fluid type should level off around 1200px wide; beyond that, nothing needs to keep growing | UTOPIA | S
- TX-009 | Small companion text (captions, credits, footnotes) can go below body size, used sparingly, never under 14px | USWDS, GOV | S
- TX-010 | Set sizes in rem so the reader's own browser text setting still scales them | GOV, WCAG | S
- TX-011 | Text can be zoomed to 200% without loss of content or function | WCAG | S
- TX-012 | Point sizes in a system are a small set used everywhere; don't invent one-off sizes | GOV, CARBON | S
- TX-013 | A new style aligns to an existing point on the type scale | GOV | S
- TX-014 | Labels in buttons and controls use a dedicated, smaller label style, not body or headings | MAT | S
- TX-015 | Tabular figures wherever numbers are compared or change | MAT, CARBON | S

## Part 2. Headings: size, steps and proportion

- TX-016 | Headings only as much bigger as needed to be seen: the smallest step that makes a visible difference | BUT | S
- TX-017 | There is no need to double the body size for emphasis; space and weight do most of the work | BUT | S
- TX-018 | Emphasise a heading first with space above and below, then weight, then size | BUT | S
- TX-019 | Top heading on desktop about 48px; second level about 36px; third about 24px | GOV | R
- TX-020 | Display sizes are for very short text only (a word or a number), not sentences | MAT | S
- TX-021 | Two or three heading levels on a page; more becomes confusing | BUT | S
- TX-022 | Each heading level has one size everywhere on the site | GOV, CARBON | S
- TX-023 | Headings are bold, not italic, never underlined, never all caps | BUT | S
- TX-024 | Headings are sentence case, not Title Case | BUT, GOV | S
- TX-025 | Headings are left-aligned like the text they introduce | BUT, USWDS | S
- TX-026 | Big headings get slightly tighter letter spacing; body text keeps the designer's spacing | USWDS | S
- TX-027 | Heading line height 1.0 to 1.35 (about 1.2); body line height about 1.5 | USWDS, MAT | S
- TX-028 | A lighter but much larger heading can outrank a bold smaller one; balance size against weight | CARBON | S
- TX-029 | Semibold is for headings, never for long text | CARBON | S
- TX-030 | A page title that is a long sentence belongs in a smaller size, or should be shortened | BUT, GOV | S

## Part 3. Line length (measure)

- TX-031 | Body text: 45 to 75 characters per line including spaces; 66 is the ideal | BRING, BUT, USWDS | R
- TX-032 | Baymard's testing: 50 to 75 characters; longer lines look intimidating and people skip the text | BAY | R
- TX-033 | Never more than 80 characters per line | WCAG, BAY | S
- TX-034 | Too-short lines break reading rhythm and make people jump to the next line too early | BAY | R
- TX-035 | The alphabet test: 2 to 3 alphabets (52 to 78 characters) fit on a line | BUT | S
- TX-036 | Set the measure in font-relative units (about 30 to 34em, or 60 to 70ch) so it holds when text grows | BAY, EL | S
- TX-037 | Lead text can use a shorter measure than body, because it's bigger | USWDS | S
- TX-038 | Short passages (captions, alerts, helper text) can sit outside the ideal range | USWDS | S
- TX-039 | Narrow columns: 30 to 50 characters is acceptable for short text | BRING | S
- TX-040 | Side panels under about 30 characters per line hold labels and short facts, not paragraphs | BRING, BAY | S
- TX-041 | Headings at display sizes: about 20 to 35 characters per line | BRING | S
- TX-042 | A wide layout never means wide paragraphs: paragraphs keep their measure inside wide rows | SMASH, USWDS | R
- TX-043 | Lists of short items can run 2 or 3 across on desktop instead of stretching lines | NNDISP, MAT | S
- TX-044 | Longer lines need a touch more line height; shorter lines can be tighter | USWDS | S
- TX-045 | Table cells and fact values are not paragraphs; they can be shorter, but must not wrap mid-value | GOV, USWDS | S

## Part 4. Where lines break

- TX-046 | Balance headings of up to 6 lines so no line is much shorter than the rest | WRAP | S
- TX-047 | Balance headings, pull quotes and short intros; not body paragraphs | WRAP | S
- TX-048 | Balanced text still keeps the box's width; inside cards and panels check the empty space it leaves | WRAP | S
- TX-049 | No single word alone on the last line of a paragraph | BRING, LATIN | S
- TX-050 | Break headline lines at natural phrases, not mid-phrase | BUT, LATIN | S
- TX-051 | No hyphenation in headings | BUT | S
- TX-052 | Keep a heading with the text that follows it; never strand it at a column or card bottom | BUT | S
- TX-053 | Dates stay on one line ("31 December 2027") | GOV, BUT | S
- TX-054 | Money, phone numbers, postcodes, company numbers and units stay on one line | GOV, BUT | S
- TX-055 | Names of places and companies break between words only when they must, never after one word | BUT | S
- TX-056 | A label of 3 words or fewer fits on one line in its column | MAT, GOV | S
- TX-057 | A link or button label never breaks across more than 2 lines on desktop | MAT, GOV | S
- TX-058 | Long unbroken strings (URLs, emails) may break anywhere so they don't overflow | WCAG | S
- TX-059 | Text never overflows its box or gets cut off at any width or zoom | WCAG | S
- TX-060 | Line breaks are decided by the browser from rules; no hand-placed breaks that fail at other widths | WRAP, UTOPIA | S

## Part 5. Alignment

- TX-061 | Set text flush left: it gives the eye a constant starting point | USWDS, SMASH | R
- TX-062 | Never justify web text: the browser can't space it well | USWDS, WCAG | S
- TX-063 | Don't centre blocks of text; centre only very short lines, and sparingly | BUT, USWDS | S
- TX-064 | Headings, text, lists and buttons in one section share one left edge | CARBON, USWDS | S
- TX-065 | Side panel text aligns to its own left edge, with the same inside padding as other panels | CARBON | S
- TX-066 | Numbers in columns align right, on tabular figures | GOV, CARBON | S
- TX-067 | Labels and their values in a fact list line up in two clean columns, or stack; never a ragged mix | GOV, CARBON | S
- TX-068 | Tops of side-by-side columns line up (first heading with first heading) | CARBON | S
- TX-069 | Text in a panel never sits closer to the panel edge than to the next block | USWDS, RUI | S
- TX-070 | Don't indent paragraphs on the web; separate them with space | USWDS, BUT | S

## Part 6. Vertical spacing of text

- TX-071 | Body line height 1.3 to 1.5 for running text: GOV.UK uses 1.32 (25px on 19px); WCAG AAA asks 1.5. Decision 1 Jan 2027: 1.32 on laptops and desktops (Rais chose it side by side with GOV.UK), 1.5 on phones | GOV, WCAG, USWDS, SMASH | S
- TX-072 | Space between paragraphs: at least 1em, no more than 1.5em | USWDS | S
- TX-073 | Space between list items: at least 0.5em | USWDS | S
- TX-074 | More space above a heading than below it: at least 1.5 times | USWDS | S
- TX-075 | Line heights sit on a shared vertical rhythm (GOV.UK uses multiples of 5px) | GOV, CARBON | S
- TX-076 | The gap between a heading and its text is the same everywhere | GOV, CARBON | S
- TX-077 | Layout survives user text spacing: line height 1.5, paragraph 2x, letters 0.12em, words 0.16em | WCAG | S
- TX-078 | Text should look neither dense nor loose; the reader shouldn't notice the line spacing | USWDS | S
- TX-079 | Small text needs more line height, not less | SMASH | S
- TX-080 | Side-by-side columns use the same line rhythm so rows don't drift | CARBON | S

## Part 7. Proportion of text on a desktop screen

- TX-081 | Text blocks sit in a column about 45 to 75 characters wide; the rest of the row is for other content or space | USWDS, SMASH | R
- TX-082 | Desktop text needs generous side margins: as much as 4 to 5 units from adjacent elements | USWDS | S
- TX-083 | The first screen shows the heading, the answer in a sentence or two, and the start of the main task | NNDISP, NN | R
- TX-084 | Important points in the first two paragraphs | NN | R
- TX-085 | Paragraphs of 1 to 3 sentences on screen; walls of text are skipped | NN, GOV | R
- TX-086 | Headings every few paragraphs so the page can be scanned | NN | R
- TX-087 | Related text sits together in one screen, not split by big gaps or bands | NNDISP | R
- TX-088 | Reduce density only on purpose: one complex point, or a first visit's key message | NNDISP | R
- TX-089 | Lists and bullets break up text that would otherwise be long lines | BAY | R
- TX-090 | A heading's width and the text under it look related: the heading isn't hugely wider than its text | BRING, CARBON | S

## Part 8. Emphasis, case and colour of text

- TX-091 | Avoid long runs of bold or italic; use a callout or heading instead | USWDS | S
- TX-092 | Avoid uppercase text longer than a few words | USWDS, BUT | S
- TX-093 | Emphasise with a small size step; it will be less than you think | BUT | S
- TX-094 | Running text stays a neutral colour; colour is for links and status | CARBON | S
- TX-095 | Links are underlined | MAT, GOV | S
- TX-096 | Text contrast at least 4.5:1, large text 3:1 | WCAG, MAT | S

## Part 9. Checking it

- TX-097 | Measure characters per line on real pages at 1366, 1440 and 1920 wide | BAY, BUT | S
- TX-098 | Look for one-word last lines, split dates and numbers, and labels wrapping in narrow panels | BRING, BUT | S
- TX-099 | Check the page with the browser's text at 200% and with user text spacing | WCAG | S
- TX-100 | Look at it on a real laptop at arm's length; when it looks right, it is right | SMASH, BUT | S
