# 34. Header, footer, logo and site icons (100 rules)

Asked for by Rais, 1 Jan 2027: "rules and resources for those that work on headers and footers on websites and
logos". Read on 1 Jan 2027: Nielsen Norman Group on footers and on logo placement (a study of brand recall), the
GOV.UK Design System header guidance, and Evil Martians' favicon guide (updated 2026). Also cited: WCAG 2.2, the ARIA
Authoring Practices, GOV.UK patterns and brand-identity references. Source codes in `00-sources.md`. Record:
`runs/2027-01-01-privacy-header-footer.md`.

## Part 1. The header

- HF-001 | Every page has the same header, in the same place | NN, GOV | R
- HF-002 | Logo top left: 89% more people remembered the brand than with a right-hand logo | NNLOGO | R
- HF-003 | The logo links to the homepage | NN, NNLOGO | R
- HF-004 | The logo link has a clear name for screen readers ("Hobwell, home") | WCAG, GOVHEAD | R
- HF-005 | Keep the header short; it shouldn't push the page's main content down | NN, GOV | R
- HF-006 | One main action in the header at most, and never competing with the page's own | NN, GOV | R
- HF-007 | A skip link to the main content is the first thing a keyboard reaches | WCAG, GOV | S
- HF-008 | The header is a banner landmark, with the menu inside a labelled nav | WCAG, APG | S
- HF-009 | Sign in sits in the header's utility area, top right | NN | R
- HF-010 | Site search, where there is one, sits in the header | NN | R
- HF-011 | Don't put the organisation's internal structure in the header; use the visitor's words | NN, GOV | R
- HF-012 | The header works at 320px wide and 400% zoom without sideways scrolling | WCAG | S
- HF-013 | A sticky header, if used, must stay small and never hide focused elements | WCAG | R
- HF-014 | The header's text and controls meet contrast rules against its background | WCAG | S
- HF-015 | No decorative movement or carousels in the header | NN, WCAG | R

## Part 2. Navigation in the header

- HF-016 | About 5 to 7 top-level items at most | NN, GOV | S
- HF-017 | Order items by what visitors come to do, most common first | NN, GOV | R
- HF-018 | Labels are short, specific and predict what's behind them | NN, GOV | R
- HF-019 | The same item has the same name everywhere | NN, WCAG | R
- HF-020 | Links look like links: visible on hover and keyboard focus | WCAG, NN | S
- HF-021 | Mark the page you're on ("you are here"), visibly and with aria-current="page" | NN, GOV, WCAG | S
- HF-022 | Each item has a tap area of at least 24px (44px on touch is better) | WCAG, GOV | S
- HF-023 | Don't use icons alone in the navigation | NN | R
- HF-024 | Avoid drop-down menus unless the site is large; if used, open on click and work with the keyboard | NN, APG | R
- HF-025 | Don't repeat the same link twice in the header at the same size | NN | R
- HF-026 | Don't change the menu between pages | NN, WCAG | R
- HF-027 | Keep the main navigation visible on larger screens | NN | R
- HF-028 | Don't hide important tasks only in the footer | NN | R
- HF-029 | Links in the header go to pages, not to surprises (downloads, pop-ups) | NN | R
- HF-030 | Test the labels with real people when unsure | NN | R

## Part 3. The header on phones

- HF-031 | On phones, show the logo, the single main action and a menu button | NN, GOV | R
- HF-032 | The menu button says "Menu" in words, not only a hamburger icon | NN | R
- HF-033 | The menu button says whether it's open (aria-expanded) and controls the menu (aria-controls) | APG, WCAG | S
- HF-034 | The opened menu keeps focus in a sensible order and closes with Escape | APG, WCAG | R
- HF-035 | Opening the menu doesn't shift the page unexpectedly | WCAG | R
- HF-036 | Menu items are full-width, easy-to-tap rows | NN, GOV | R
- HF-037 | The menu works without JavaScript or degrades to visible links | GOV | R
- HF-038 | The phone header stays under about 64px tall | NN | R
- HF-039 | The main action in the phone header is the site's most important task | NN | R
- HF-040 | Don't hide sign-in or contact so deep that people can't find it | NN | R
- HF-041 | The menu's labels match the desktop labels | NN | R
- HF-042 | Test the menu with a screen reader (VoiceOver, TalkBack) | WCAG | R

## Part 4. What the footer contains

- HF-043 | A footer on every page, consistent and predictable | NNFOOT | R
- HF-044 | Utility links: contact, customer service, privacy, terms | NNFOOT | R
- HF-045 | Always include contact details in the footer, even if they're also at the top | NNFOOT | R
- HF-046 | Company details the law requires: registered name, number, office | TDR | S
- HF-047 | "Doormat" navigation (the main sections again) helps on long pages | NNFOOT | R
- HF-048 | Secondary tasks (for trades, press, partners) belong in the footer | NNFOOT | R
- HF-049 | A site-map style footer only for the first two levels, not every page | NNFOOT | R
- HF-050 | Link to a full site map page if the site is large | NNFOOT | R
- HF-051 | Awards, memberships or independent reviews can build trust in the footer, if they're real | NNFOOT | R
- HF-052 | Social links only for accounts that are active | NNFOOT | R
- HF-053 | A way to change the cookie choice, on every page | ICO, ICOSAT | R
- HF-054 | The accessibility statement is linked from every page | GOV, WCAG | R
- HF-055 | Registration numbers that build trust (ICO, VAT, trade bodies) belong in the footer | ICO, TDR | R
- HF-056 | An independent-status line where confusion is possible ("not a government service") | DMCC, NNFOOT | R
- HF-057 | Say how quickly people can expect a reply, if that promise can be kept | NN | R
- HF-058 | A copyright line is optional; if used, keep it short and current | NNFOOT | R
- HF-059 | Don't put marketing sign-ups in the footer without saying what they send | ICO, NNFOOT | R
- HF-060 | Contextual footers (different for members, or for trades) only if they stay predictable | NNFOOT | R
- HF-061 | The footer mustn't slow the page down | NNFOOT, VITALS | R
- HF-062 | A "back to top" link is unnecessary if the footer repeats the main navigation | NNFOOT | R

## Part 5. How the footer looks

- HF-063 | Group links under clear headings; use visual hierarchy for headings and links | NNFOOT | R
- HF-064 | Use conventional labels ("Contact", not "Reach out"; "Help", not "Resources") | NNFOOT | R
- HF-065 | No more than two levels of links | NNFOOT | R
- HF-066 | Legible size and contrast: no tiny grey text | NNFOOT, WCAG | S
- HF-067 | Never hide or collapse the footer behind an accordion | NNFOOT | R
- HF-068 | Each group is a labelled navigation region | WCAG, APG | S
- HF-069 | Tap areas at least 24px, 44px preferred on touch | WCAG | S
- HF-070 | Keep the legal line readable: short sentences, full stops | GOV | R
- HF-071 | Single column on phones, in the same order as on desktop | NN | R
- HF-072 | Mark the current page in the footer too | NN, WCAG | S

## Part 6. The logo

- HF-073 | A logo should be simple, distinctive, memorable and appropriate | WHEELER | R
- HF-074 | It must work small (a 16px site icon), in one colour and on dark and light backgrounds | WHEELER, FAVICON | R
- HF-075 | Hard-to-read script logos were remembered less: keep the name legible | NNLOGO | R
- HF-076 | Serve the logo as SVG for sharpness at every size | FAVICON, GOV | R
- HF-077 | Set width and height so the page doesn't jump | VITALS | S
- HF-078 | The mark and wordmark have a clear-space rule and minimum size | WHEELER | R
- HF-079 | Don't stretch, recolour or add effects to the logo | WHEELER | R
- HF-080 | Use the same logo everywhere: site, emails, social, documents, vans | WHEELER | R
- HF-081 | Don't change a logo lightly: recognition builds slowly and is easily lost | WHEELER, NNLOGO | R
- HF-082 | Unusual positions don't make a brand seem more unique (no difference found) | NNLOGO | R
- HF-083 | Write down the logo's rules in a one-page brand guide | WHEELER | R
- HF-084 | The logo's colours come from the site palette | WHEELER | R
- HF-085 | Keep a high-resolution master (SVG) and exported versions in one place | WHEELER, FAVICON | R

## Part 7. Site icons (favicons) and sharing

- HF-086 | favicon.ico at the site root (32x32 is enough), with sizes set on its link | FAVICON | S
- HF-087 | An SVG icon for modern browsers, which can switch for dark mode | FAVICON | S
- HF-088 | A 180x180 apple-touch-icon with padding and a background colour | FAVICON | S
- HF-089 | A web app manifest with 192 and 512 icons and a maskable 512 icon (safe zone 409px circle) | FAVICON | S
- HF-090 | Don't use rel="shortcut icon"; it was never valid | FAVICON | S
- HF-091 | Drop obsolete icon formats (Windows tiles, Safari mask icons) | FAVICON | R
- HF-092 | Optimise icon files (SVGO, reduced-palette PNGs) | FAVICON | R
- HF-093 | Check the icon is still recognisable at 16px | FAVICON | R
- HF-094 | A theme colour in the head that matches the header | GOV, VITALS | S
- HF-095 | A sharing image (1200x630) with the logo for links shared on WhatsApp and social media | OG | S
- HF-096 | The site name in sharing tags is the brand name | OG | S
- HF-097 | A different icon for test sites avoids confusing them with the live site | FAVICON | R
- HF-098 | Emails use the same logo, with alt text | NOTIFY, WCAG | R
- HF-099 | The logo in structured data (Organization) points to a square, high-resolution file | SCHEMA | S
- HF-100 | Re-check header, footer and icons whenever the logo or navigation changes | GOV | R

## Where Hobwell stands (1 Jan 2027)

| Area | Status | Detail |
| --- | --- | --- |
| Header (Part 1) | Pass | Same on every page, logo top left linking home, skip link, one header button, labelled nav. Fixed today: the logo link's name ("Hobwell, home", HF-004). |
| Navigation (Part 2) | Pass | 5 items, visitors' words. Added today: "you are here" marker with aria-current (HF-021, HF-072). |
| Phone header (Part 3) | Pass | Logo, "Check a builder" and a "Menu" button with aria-expanded. Screen-reader test on a real phone is for Rais (HF-042). |
| Footer content (Part 4) | Partly | Grouped links, contact, company details, independent status, accessibility. Added today: "Cookie settings" (HF-053). Waiting: the ICO number (HF-055) and a Terms link once terms exist. |
| Footer look (Part 5) | Pass | Headed groups, labelled nav regions, readable size. |
| Logo (Part 6) | Pass, one gap | SVG mark, legible lowercase wordmark, top left, one colour works. Gap: no one-page brand guide (HF-083). No change recommended to the logo itself (HF-081). |
| Site icons (Part 7) | Pass | favicon.ico, SVG, apple-touch-icon, manifest with 192, 512 and maskable icons, theme colour, sharing images. |
