# 16. Commonly missed: what audits find again and again

100 things that site reviews keep finding. S = scriptable, R = review. Sources: WEBAIM (WebAIM Million: the most
common accessibility failures on 1 million homepages), ALMANAC (HTTP Archive Web Almanac), NN (NN/g top web design
mistakes; homepage and form usability studies), BAY (Baymard's most common UX issues), GSC (Google Search Central:
common SEO mistakes), OWASP (Top 10 and secure headers), OPQ (Opquast's most failed rules), FALSE (the "falsehoods
programmers believe about names, addresses and phone numbers" lists), GOV (GOV.UK Service Manual), CMA, ICO, VITALS.

## Accessibility (WebAIM Million: 96% of homepages fail)
- M-001 | Low-contrast text (the most common failure) | WEBAIM | S
- M-002 | Images missing alt text | WEBAIM | S
- M-003 | Empty links (icon links with no name) | WEBAIM | S
- M-004 | Form inputs without labels | WEBAIM | S
- M-005 | Empty buttons | WEBAIM | S
- M-006 | Missing page language | WEBAIM | S
- M-007 | Skipped heading levels | WEBAIM | S
- M-008 | Focus outline removed with no replacement | WEBAIM, WCAG | S
- M-009 | Dynamic content not announced to screen readers | WCAG | R
- M-010 | Menus and pop-ups that trap or lose keyboard focus | WCAG | R
- M-011 | Placeholder used instead of a label | NN, WCAG | S
- M-012 | Link text "click here", "more", "read more" | WEBAIM | S
- M-013 | Errors shown in colour only | WCAG | S
- M-014 | Touch targets under 44px on phones | WCAG, MAT | S
- M-015 | Text in images | WCAG | R

## Forms and input
- M-016 | Inputs reject valid formats (spaces in phone numbers, lower-case postcodes) | BAY, FALSE | S
- M-017 | Names with apostrophes, hyphens or accents break things (O'Brien, Zoë) | FALSE | S
- M-018 | Phone numbers assumed to be one format | FALSE | S
- M-019 | Input lost after an error or on going back | BAY | S
- M-020 | Double submits create duplicates | BAY | S
- M-021 | Validation fires while typing | BAY | R
- M-022 | Error messages that blame or don't say how to fix | NN, GOV | R
- M-023 | Missing autocomplete and the wrong phone keyboard | BAY | S
- M-024 | Required fields not marked, or optional ones not said | BAY, GOV | R
- M-025 | CAPTCHA or bot checks that block real people | BAY, WCAG | R

## Edge cases and states
- M-026 | No empty state (no results, nothing yet) | NN | R
- M-027 | No loading state for slow answers | NN | R
- M-028 | No error state when a service is down | GOV | R
- M-029 | Very long names break the layout | FALSE | S
- M-030 | Very short or odd input (one letter, only numbers) | FALSE | S
- M-031 | Back button loses the result | NN | R
- M-032 | Refresh loses the result | NN | R
- M-033 | Results can't be linked or shared | NN | R
- M-034 | Two tabs or two searches at once interfere | TOG | R
- M-035 | Offline or flaky connection gives a blank page | GOV | R
- M-036 | Old browsers or no JavaScript leave a dead page | GOV | R
- M-037 | Time zones and dates written ambiguously (01/02) | GOV | S
- M-038 | Numbers without units or context | NN | R

## Content
- M-039 | The homepage doesn't say what the site does | NN | R
- M-040 | Jargon the audience doesn't use | NN, GOV | R
- M-041 | Claims without proof | NN, STAN | R
- M-042 | Out-of-date content and dates | STAN | R
- M-043 | Duplicate content saying the same thing twice | GSC, NN | R
- M-044 | Typos and broken grammar | STAN | S
- M-045 | Generic stock photos | NN | R
- M-046 | No contact details or slow replies | STAN | R
- M-047 | Prices and fees hidden until late | CMA, NN | R
- M-048 | Unclear what happens after pressing the button | GOV | R

## Navigation
- M-049 | Logo doesn't link home | NN | S
- M-050 | Current page not shown in the menu | NN | R
- M-051 | Menu labels in company language | NN | R
- M-052 | Dead ends: pages with no next step | NN | R
- M-053 | Same link text going to different places | WCAG | S
- M-054 | Links that look like plain text, or text that looks like links | NN | R
- M-055 | Opening new windows without warning | WCAG, NN | S
- M-056 | No way back to the main task from deep pages | NN | R

## Mobile
- M-057 | Sticky bars and banners covering content | NN, LUKEW | R
- M-058 | Pop-ups that are hard to close on a phone | NN | R
- M-059 | Horizontal scrolling at 320px | WCAG | S
- M-060 | Inputs that zoom the page on iPhone (font under 16px) | LUKEW | S
- M-061 | Hover-only information | NN | R
- M-062 | Tiny text in footers and legal lines | NN | S

## Performance (Web Almanac)
- M-063 | Unoptimised images (the biggest weight) | ALMANAC | S
- M-064 | Render-blocking scripts and styles | ALMANAC | S
- M-065 | Layout shift from late fonts, images or banners | ALMANAC | S
- M-066 | Third-party scripts slowing everything | ALMANAC | S
- M-067 | No caching of static files | ALMANAC | S
- M-068 | Huge JavaScript for a simple page | ALMANAC | S
- M-069 | Web fonts without fallbacks matched in size | ALMANAC | S
- M-070 | Lazy-loading the main image | VITALS | S

## Search (Google's common mistakes)
- M-071 | Missing or duplicate titles and descriptions | GSC | S
- M-072 | No canonical; duplicate URLs | GSC | S
- M-073 | Important pages not linked internally | GSC | S
- M-074 | Blocked by robots or noindex left on | GSC | S
- M-075 | Missing structured data that would help | GSC | S
- M-076 | Images without descriptive file names and alt | GSC | S
- M-077 | No sitemap update after big changes | GSC | S
- M-078 | Content that doesn't match what people search | GSC | R

## Security and privacy
- M-079 | Missing security headers | OWASP | S
- M-080 | Personal data in URLs | OWASP, ICO | S
- M-081 | Forms without rate limits or bot protection | OWASP | R
- M-082 | Trackers firing before consent | ICO | S
- M-083 | Privacy notice not linked where data is collected | ICO | S
- M-084 | Emails sent without confirmation (double opt-in) | ICO | R
- M-085 | Error messages leaking technical details | OWASP | R
- M-086 | Third-party scripts loaded without need | OWASP, ALMANAC | R

## Trust and law
- M-087 | No company details on the site | CH | S
- M-088 | Fake urgency, scarcity or reviews | CMA | R
- M-089 | Pre-ticked consent boxes | ICO, CMA | S
- M-090 | Hard-to-find cancellation or unsubscribe | CMA | R
- M-091 | Examples presented as real | CMA | R
- M-092 | "Free" that isn't fully free | CMA | R

## Process
- M-093 | Never tested with real users | NN, GOV | R
- M-094 | Tested only on the designer's laptop | GOV | R
- M-095 | No analytics on the core task | HEART | S
- M-096 | No owner for content after launch | GOV | R
- M-097 | Launch without a rollback | GOV | R
- M-098 | 404 page with no way forward | NN | R
- M-099 | Emails and notifications never tested end to end | GOV | R
- M-100 | Nobody re-checks links, claims and speed after launch | OPQ, GOV | R
