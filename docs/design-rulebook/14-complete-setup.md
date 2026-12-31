# 14. The complete setup: every step a good website goes through

100 steps from sources that describe the whole process of making and launching a site, used to check nothing is
missed. S = checkable by script, R = review. Sources: ISO (ISO 9241-210 human-centred design), GOVSS (GOV.UK Service
Standard), GOVSM (GOV.UK Service Manual), NN (Nielsen Norman Group), HALL (Erika Hall, Just Enough Research),
PORTIGAL (Steve Portigal, Interviewing Users), TORRES (Teresa Torres, Continuous Discovery Habits), KRUG (Don't Make Me
Think / Rocket Surgery Made Easy), HEART (Google's HEART metrics), BAY (Baymard), OPQ (Opquast web quality checklist),
FEC (Front-End Checklist), VITALS (web.dev), GSC (Google Search Central SEO starter guide), SCHEMA (schema.org),
OG (Open Graph protocol), WCAG, OWASP (secure headers), ICO (UK GDPR and PECR cookie rules), CMA (consumer law),
CH (Companies Act 2006 and the 2015 business-names regulations: website disclosure), FROST (Atomic Design).

## 1. Discover: understand the people and the problem
- X-001 | Talk to real users before designing: who they are, what they're trying to do | ISO, GOVSS, HALL | R
- X-002 | Understand the whole problem, beyond the part your site touches | GOVSS | R
- X-003 | Interview a handful of people in the target group, in their words, about a recent real case | PORTIGAL, HALL | R
- X-004 | Map the journey: before, during and after using the site | GOVSM, NN | R
- X-005 | Review competitors and alternatives users already use | NN, BAY | R
- X-006 | Audit the current site: what works, what's used, what's ignored (analytics) | NN, GOVSM | R
- X-007 | Inventory the existing content before replacing it | NN, GOVSM | R
- X-008 | Gather the words users search with | GSC, NN | R
- X-009 | Write down assumptions and test the riskiest first | TORRES, HALL | R
- X-010 | Check legal and policy constraints early | GOVSS, ICO | R

## 2. Define: goals and how success is measured
- X-011 | One clear goal for the page and the site | NN, GOVSS | R
- X-012 | Define success metrics before launch (task success, adoption, retention, happiness) | HEART, GOVSS | R
- X-013 | Record a baseline from the current site to compare against | HEART, GOVSM | R
- X-014 | Map each goal to signals and metrics you can actually collect | HEART | R
- X-015 | Decide who owns the page and how decisions are made | GOVSS | R
- X-016 | Prioritise by user need, not by stakeholder wish | GOVSS, NN | R
- X-017 | Know the constraints: budget, time, tech, content owners | GOVSM | R

## 3. Information architecture and navigation
- X-018 | Every page answers: where am I, what can I do, where can I go | NN, KRUG | R
- X-019 | Navigation uses the users' words and is the same on every page | NN, GOVSM | R
- X-020 | Every important destination is reachable from the homepage or the menu | NN, OPQ | R
- X-021 | Signed-in users can find sign-in and their account from every page | NN, BAY | R
- X-022 | Footer carries the secondary routes: help, contact, legal, accessibility | NN, OPQ | R
- X-023 | Test the structure with users (tree testing or card sorting) | NN | R
- X-024 | No orphan pages; internal links connect related pages | GSC, NN | R
- X-025 | A useful 404 page with search and main links | NN, OPQ | R

## 4. Content
- X-026 | Write content before design (content-first) | GOVSM, NN | R
- X-027 | Plain English for the audience's reading age | GOVSM | S
- X-028 | Every claim is accurate, dated where needed and has an owner | GOVSM, CMA | R
- X-029 | A content style guide and word list keep it consistent | GOVSM | R
- X-030 | Content is reviewed by someone who knows the users | GOVSM | R
- X-031 | Contact details are easy to find on every page | OPQ, NN | S
- X-032 | About information: who runs the site and why | NN, OPQ | R

## 5. Design system
- X-033 | One set of tokens: colour, type, spacing, radius | FROST, NN | S
- X-034 | Reusable components with every state designed (hover, focus, error, empty, loading) | FROST, NN | R
- X-035 | Components documented so other pages reuse them | FROST, GOVSM | R
- X-036 | Mobile first, then larger screens | NN, VITALS | R
- X-037 | The homepage's system is applied across the rest of the site | FROST, NN | R
- X-038 | Design for empty, error and slow states, not only the happy path | NN, BAY | R

## 6. Build quality (the head and the markup)
- X-039 | Valid, semantic HTML with one h1 and an ordered heading outline | FEC, WCAG | S
- X-040 | lang attribute and charset set | FEC, WCAG | S
- X-041 | A unique, descriptive title on every page | GSC, FEC | S
- X-042 | A meta description written for the search result | GSC | S
- X-043 | A canonical URL | GSC, FEC | S
- X-044 | Open Graph and social tags with a share image | OG, FEC | S
- X-045 | Favicons for browsers, phones and tabs (ico, svg, apple-touch) | FEC | S
- X-046 | Web app manifest and theme-color | FEC, VITALS | S
- X-047 | Structured data (Organization, WebSite with search) | SCHEMA, GSC | S
- X-048 | No console errors and no broken links | FEC, OPQ | S
- X-049 | Works without JavaScript for the core path, or degrades gracefully | GOVSM, OPQ | R
- X-050 | Works in the browsers and devices the audience uses | GOVSM, OPQ | R
- X-051 | Print styles for pages people print (a check result) | OPQ, FEC | S

## 7. Accessibility as a process
- X-052 | Meet WCAG 2.2 AA | WCAG, GOVSS | S
- X-053 | Test with a screen reader (VoiceOver, NVDA) and keyboard only | GOVSM, WCAG | R
- X-054 | Test at 200% and 400% zoom and with text spacing changed | WCAG | R
- X-055 | Test in Windows high-contrast mode | WCAG | R
- X-056 | Publish an accessibility statement | GOVSM | S
- X-057 | Include disabled people in research | GOVSM, ISO | R

## 8. Performance
- X-058 | Core Web Vitals good on a mid-range phone: LCP under 2.5s, INP under 200ms, CLS under 0.1 | VITALS | S
- X-059 | Set a performance budget and check it before each release | VITALS | S
- X-060 | Test on a real phone over a slow connection | VITALS, GOVSM | R
- X-061 | Fonts preloaded and swap without layout shift | VITALS | S
- X-062 | Images sized, compressed and in modern formats | VITALS | S
- X-063 | Monitor real-user speed after launch | VITALS | S

## 9. Search
- X-064 | The page targets the words people search with, in title, h1 and text | GSC | R
- X-065 | Keep or improve rankings when replacing a page: same URL, keep valuable content and links | GSC | R
- X-066 | Internal links from the homepage to the most important pages | GSC | S
- X-067 | Sitemap lists the page; robots allow it once live | GSC | S
- X-068 | Remove "noindex" from the draft when it goes live | GSC | S
- X-069 | Check the result in Search Console after launch | GSC | R

## 10. Security and privacy
- X-070 | HTTPS everywhere with HSTS | OWASP | S
- X-071 | Security headers: nosniff, referrer policy, frame options, CSP | OWASP | S
- X-072 | Forms protected against bots and abuse, without blocking people | OWASP, GOVSM | R
- X-073 | Validate every input on the server | OWASP | R
- X-074 | Only collect personal data you need, and say why at the point of collection | ICO | R
- X-075 | A privacy notice linked from every form and the footer | ICO | S
- X-076 | Cookie consent for any non-essential cookies or trackers (PECR) | ICO | S
- X-077 | Email sign-ups are confirmed (double opt-in) and can be stopped | ICO | R

## 11. Legal and trust (UK)
- X-078 | Company name, number, registered office and contact on the site | CH | S
- X-079 | Prices and "free" claims are true and complete | CMA | R
- X-080 | No fake urgency, hidden costs or misleading reviews | CMA | R
- X-081 | Terms of use linked in the footer | CMA, OPQ | S
- X-082 | Claims about data sources and freshness are accurate | CMA | R

## 12. Measurement
- X-083 | Analytics installed and respecting privacy | HEART, ICO | S
- X-084 | Track the key task (search started, check viewed, quote checked) as events | HEART | S
- X-085 | Track where people drop off in the key task | HEART, BAY | R
- X-086 | A way for users to give feedback on the page | GOVSM, NN | R
- X-087 | Error monitoring for the live page | GOVSM | S

## 13. Test with people
- X-088 | Usability test with 5 users per round, then fix and repeat | NN, KRUG | R
- X-089 | Test the riskiest task first (here: checking a builder) | KRUG, NN | R
- X-090 | First-click and five-second tests on the homepage | NN | R
- X-091 | Compare against the old page with the same tasks | NN, HEART | R
- X-092 | Test on the devices users really have | GOVSM | R

## 14. Launch
- X-093 | A launch checklist, signed off before going live | GOVSM, FEC | R
- X-094 | Switch with the same URL, or redirect old URLs | GSC | S
- X-095 | A rollback plan if something breaks | GOVSM | R
- X-096 | Check the live page straight after launch: links, forms, emails, analytics | GOVSM, OPQ | S
- X-097 | Tell existing users about big changes when it affects them | GOVSM | R

## 15. After launch
- X-098 | Review metrics against the baseline after 2 and 6 weeks | HEART, GOVSS | R
- X-099 | Keep a backlog of findings and improve in small, measured steps | GOVSS, TORRES | R
- X-100 | Re-test regularly: content accuracy, links, accessibility, speed | GOVSM, OPQ | S
