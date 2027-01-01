# 37. Computers and browsers: fitting wide screens well (100 rules)

Asked for by Rais, 1 Jan 2027: phones "seem great" but computers don't fit "smooth and seamless". The cause has a
name. Nielsen Norman Group's study of mobile-first sites on desktop (NNDISP, 2023) calls it content dispersion:
the page designed for a phone is stretched onto a big screen, so text and images grow, white space balloons,
related content splits across screens, pages get long, and people trust the site less. Built on that study, NN/g's
"Mobile first is not mobile only" (NNMOB), GOV.UK's layout system (two-thirds and one-third, 1020px max), the US Web
Design System's grid (1024px container), IBM Carbon's 2x grid and Google Material 3's large-window layouts, plus
the typography sources already in the rulebook. Source codes in `00-sources.md`.
Earlier general layout rules still apply (chapter 3: L-003, L-004, L-009, L-036, L-044, L-070, L-092, L-093, L-094).

## Part 1. Design for the computer on purpose, not by stretching the phone

- DK-001 | Mobile first is not mobile only: design the desktop layout deliberately, don't just widen the phone one | NNMOB | R
- DK-002 | Check every page type at desktop sizes before calling it done; stretched pages hide their problems | NNDISP | R
- DK-003 | Watch for content dispersion: big text, big images and big gaps spreading little content over many screens | NNDISP | R
- DK-004 | Dispersion raises scrolling, memory load and frustration, and lowers trust; treat it as a usability bug | NNDISP | R
- DK-005 | Keep related content together in the same screen so people can compare without scrolling back | NNDISP | R
- DK-006 | Use the extra width for content, not for emptiness: a wide screen should show more at once | NNDISP, CARBON | R
- DK-007 | Don't port phone-only patterns (hamburger menus, search icons, accordions, bottom bars) to the desktop | NNMOB | R
- DK-008 | Show navigation openly on desktop; hidden menus are used far less there | NNMOB | R
- DK-009 | Show a search box, not only a search icon, on desktop | NNMOB | R
- DK-010 | Limit accordions on desktop; show the content, or lay it out so it scans without clicks | NNDISP | R
- DK-011 | Sticky bars meant for thumbs (bottom action docks) don't belong on desktop | NNMOB | S
- DK-012 | Dispersion can help in one place (a complex step, one key message); never across a whole page | NNDISP | R
- DK-013 | Large images must earn their space with information; decorative ones only push content down | NNDISP | R
- DK-014 | Avoid false bottoms: a band that ends exactly at the fold makes people think the page has ended | NNDISP | R
- DK-015 | Aim for most pages to fit in 2 to 4 desktop screens; past 6, look for dispersion | NNDISP | S

## Part 2. Page width and the container

- DK-016 | Set a maximum page width and centre it; content must never run edge to edge | GOV, USWDS | S
- DK-017 | A text-led site's container is about 1020 to 1200px; wider only if the content needs it | GOV, USWDS | S
- DK-018 | On wider screens the side margins grow, not the content | MAT, GOV | S
- DK-019 | Side margins on desktop: about 24 to 32px at the container edge, more as the window grows | USWDS, MAT | S
- DK-020 | Use one container width across all pages so edges line up when moving between pages | CARBON, GOV | S
- DK-021 | Header, content and footer share the same container edges | CARBON | S
- DK-022 | Full-bleed colour bands are fine, but their content sits in the same container | GOV, CARBON | S
- DK-023 | Don't let the container keep growing on 1920px and up; stop it and let margins grow | GOV, USWDS | S
- DK-024 | Test at the common desktop sizes: 1280, 1366, 1440, 1536, 1920 wide, and short screens (768 to 900 tall) | WCAG, GOV | S
- DK-025 | At 200% browser zoom the page reflows to one column with nothing lost | WCAG | S

## Part 3. The grid: two-thirds and one-third

- DK-026 | Use a 12-column grid on desktop (Carbon 16); columns stack below tablet width | CARBON, USWDS | S
- DK-027 | Put main content in the two-thirds column on desktop | GOV | S
- DK-028 | Use the one-third column for secondary content that helps with the main task | GOV | S
- DK-029 | Main content stays in the two-thirds column even with nothing beside it; never fill the empty third by laying reading content (paragraphs, answers, steps) side by side. Only short collections (links, cards, facts) may run in columns (corrected 1 Jan 2027: the old wording caused competing columns; L-008, L-055, DK-061, DK-062) | GOV, NN, RUI | S
- DK-030 | The third column holds related help, a summary, next steps or a preview, never ads or unrelated links | GOV, NN | S
- DK-031 | On phones the third column moves below the main content, in a sensible reading order | GOV, WCAG | S
- DK-032 | The reading and tab order follows the main content first, then the side column | WCAG | S
- DK-033 | Prefer halves, thirds and quarters; unusual splits need a reason | GOV, CARBON | S
- DK-034 | Gutters between columns: about 32px on desktop (USWDS 4 units, Carbon 32) | USWDS, CARBON | S
- DK-035 | Keep key lines: things that relate line up on shared left edges and tops | CARBON | S
- DK-036 | Forms stay one column, even on desktop; use the side column for help, not for more fields | GOV, BAY | R
- DK-037 | A form's inputs are sized to the answer (postcode short, description wide), not stretched to the column | GOV | S
- DK-038 | A sticky side summary (price, steps, selection) is useful on long desktop pages if it doesn't cover content | MAT, BAY | S
- DK-039 | Material's large-window layouts: a fixed pane about 360 to 412px beside a flexible main pane | MAT | S
- DK-040 | Lists with details (results, jobs) can show list and detail side by side on wide screens | MAT | S

## Part 4. Reading width and type on big screens

- DK-041 | Body text line length 45 to 75 characters, 66 ideal, at every screen size | BRING, BUT, GOV | S
- DK-042 | Set the measure in the text's own units (about 30 to 34em), so it holds when the font grows | EL, BUT | S
- DK-043 | Lead paragraphs can be a little wider, but stay under 75 characters | GOV, BRING | S
- DK-044 | Headings can span wider than body text, up to about 20 to 35 characters per line at display sizes | BRING | S
- DK-045 | Cap heading sizes on desktop: the top heading about 48px is enough (GOV.UK xl) | GOV, NNDISP | S
- DK-046 | Don't scale text up just because the screen is big; enlarged text is a cause of dispersion | NNDISP | R
- DK-047 | Fluid type should level off by about 1200px wide rather than keep growing | UTOPIA | S
- DK-048 | Body text stays about 16 to 19px on desktop; readers sit further from the screen, not much further | GOV, BUT | S
- DK-049 | Keep the size steps between heading levels clear but not huge on desktop (about 1.2 to 1.333 ratio) | UTOPIA, CARBON | S
- DK-050 | Short helper text sits next to what it helps, not in a far column | NN, GOV | S

## Part 5. Vertical space and rhythm

- DK-051 | Vertical spacing between sections on desktop: about 48 to 96px; bigger gaps read as the end | GOV, CARBON | S
- DK-052 | Use one spacing scale (multiples of 8px) and the same steps on every page | CARBON | S
- DK-053 | Space inside a group is smaller than space between groups (proximity) | RUI, NN | S
- DK-054 | Don't add a colour band or big gap between things people need to compare | NNDISP | R
- DK-055 | A hero on desktop should leave room in the first screen for the start of the real content | NNDISP | R
- DK-056 | Show a cue that there's more below the first screen (the next heading peeking in) | NNDISP, NN | R
- DK-057 | Keep the first screen for the main task: search box, result verdict, or form start | NN, GOV | R
- DK-058 | Use padding in fixed steps inside boxes (16px in Carbon), not percentages of the screen | CARBON | S
- DK-059 | Don't box everything; boxes add padding and push content down | RUI | S
- DK-060 | Remove empty bands that carry no content, at every width | NNDISP | R

## Part 6. Using the width well: columns of content

- DK-061 | Show 2 to 4 cards per row on desktop; one per row only on phones | MAT, NN | S
- DK-062 | Lists of short items (links, guides, towns, topics) can flow into 2 or 3 columns on desktop | NN, GOV | S
- DK-063 | Comparisons sit side by side on desktop (2 to 3 options), stacked on phones | NNDISP, BAY | R
- DK-064 | Fact lists (label and value) can use two columns on desktop when each item is short | GOV, CARBON | S
- DK-065 | Tables get full container width on desktop, with numbers right-aligned | GOV, CARBON | S
- DK-066 | A 2x2 grid beats one-per-screen for related offers: people compare at a glance | NNDISP | R
- DK-067 | Equal-height cards in a row; uneven bottoms look unfinished | CARBON, RUI | S
- DK-068 | Images in a row share one aspect ratio | CARBON | S
- DK-069 | On desktop, put a short explanation beside a large image rather than under it | NNDISP | R
- DK-070 | Use fixed-size tiles for collections (more show as the screen widens) and fluid columns for reading | CARBON | S

## Part 7. Header, navigation and footer on desktop

- DK-071 | Logo top left, navigation visible, one main action top right | NN, NNLOGO | R
- DK-072 | Header height about 64 to 80px on desktop | MAT | S
- DK-073 | Navigation items are words, not icons | NN | R
- DK-074 | Don't make the whole header sticky on desktop unless the page is a tool people work in | NNMOB | R
- DK-075 | Breadcrumbs sit under the header, in the container, left-aligned with the content | GOV | S
- DK-076 | The footer uses the container and 3 to 5 link columns on desktop | NN, GOV | S
- DK-077 | "Skip to content" is the first thing a keyboard reaches | WCAG | S
- DK-078 | Links look like links at every size; hover adds emphasis, it doesn't replace underlines | GOV, NN | S
- DK-079 | Hover states exist for every clickable thing on desktop (pointer devices expect them) | MAT, NN | S
- DK-080 | Keyboard focus is clearly visible, especially on desktop where most keyboard users are | WCAG, GOV | S

## Part 8. Interaction on desktop

- DK-081 | Buttons don't stretch full width on desktop; they fit their label | GOV, MAT | S
- DK-082 | Primary action sits where the eye ends: left-aligned under the form or content | GOV | S
- DK-083 | Inputs keep a readable width on desktop; a full-width search box over 900px wide is too long | GOV | S
- DK-084 | Dialogs on desktop are sized to content (about 480 to 640px), centred, closable with Escape | MAT, WCAG | S
- DK-085 | Menus and pop-overs open next to what opened them, not at the far edge | MAT | S
- DK-086 | Keyboard shortcuts for frequent tool actions are a bonus on desktop, never required | WCAG | S
- DK-087 | Drag and drop of files is offered on desktop alongside a normal file button | GOV, MAT | S
- DK-088 | Copy buttons confirm with text near the button ("Copied") | NN | S
- DK-089 | Tooltips only add, they never hold information you need | NN, WCAG | S
- DK-090 | Printing a result page gives a clean one-column print | GOV | S

## Part 9. Checking and keeping it right

- DK-091 | Measure each page at 1366, 1440 and 1920 wide: how much of the width the content uses and how many screens tall it is | NNDISP | S
- DK-092 | Flag any tall section (over about 500px) with more than about 300px empty on one side and nothing beside it | GOV, NNDISP | S
- DK-093 | Flag pages over 6 desktop screens tall and look for dispersion | NNDISP | S
- DK-094 | Flag lines over 75 characters at 1920 | BRING, BUT | S
- DK-095 | Flag headings over about 48px on desktop | GOV | S
- DK-096 | Flag more than 3 accordions in the main content on desktop | NNDISP | S
- DK-097 | Compare a page's desktop and phone versions side by side; same content, each laid out for its screen | NNMOB | R
- DK-098 | Check short laptop screens (768 to 900px tall): the main task starts in the first screen | NNDISP | S
- DK-099 | Watch real desktop use (scroll depth, rage clicks) and fix the worst page first | CLARITY, NN | R
- DK-100 | Change the layout system once (container, grid, spacing, type) rather than patching pages one by one | CARBON, GOV | S
