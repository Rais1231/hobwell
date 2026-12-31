# 30. Weak points: what makes a page feel weak (200 rules, homepage audit)

Asked for by Rais, 31 Dec 2026: "100 rules from different resources looking at weaknesses in visual design, then 100 for
weaknesses in visual hierarchy, information architecture, feeling connected, trustworthy, strong offer and framing".
Written as failure tests: each rule names a weak point to look for. Verdicts are for the homepage (branch
v0/design-fixes) at 390 and 1440, from screenshots and measured facts (text colours 8, backgrounds 5, text sizes
16/20/25/39/59, weights 400/600, radii 8/12/16/999, 6 buttons with 2 main, 14 links, 1 photo shown at 1024px+ only,
page 4,499px tall at 1440). Pass = no weak point. Weak = partly. Fail = the weak point is there. Untested = needs people.

## Sources (fetched 31 Dec 2026 unless marked Ref)
| Key | Source |
| --- | --- |
| NNVH | Nielsen Norman Group, "Visual Hierarchy in UX: Definition" (Gordon, 2021) |
| NNTR | Nielsen Norman Group, "Trustworthiness in Web Design: 4 Credibility Factors" (Harley, 2016) |
| NNIA | Nielsen Norman Group, "Top 10 Information Architecture Mistakes" (Nielsen, 2009) |
| NNSC | Nielsen Norman Group, "Information Scent: How Users Decide Where to Go Next" (Budiu, 2020) |
| RUI7 | Wathan and Schoger, "7 Practical Tips for Cheating at Design" (Refactoring UI, 2018) |
| EK | Erik Kennedy, "7 Rules for Creating Gorgeous UI" (Learn UI Design, 2024 update) |
| JS | Julian Shapiro, "Landing Page Copywriting" (Startup Handbook) |
| CXL | CXL, "Value Proposition Examples: 12 Real UVPs, Scored" (updated 31 Dec 2026) |
| HZ | Alex Hormozi, $100M Offers (2021): the value equation (Ref) |
| TK | Tversky and Kahneman, "The Framing of Decisions" (1981) and "Judgment under Uncertainty" (1974) (Ref) |
| OG | Oli Gardner, conversion-centred design: attention ratio, encapsulation, directional cues (Unbounce) (Ref) |
| KRUG | Steve Krug, Don't Make Me Think (Ref) |
| CIAL | Robert Cialdini, Influence (Ref) |
| LT | Lindgaard 2006; Tuch 2012: first impressions in 50 ms, complexity and prototypicality (Ref) |
| STAN | Stanford Web Credibility Guidelines (Fogg) (Ref) |
| LAWS | Laws of UX (Yablonski): Gestalt, Hick, Von Restorff, peak-end, goal-gradient (Ref) |
| DUN | April Dunford, Obviously Awesome: competitive alternatives, context (Ref) |

## Part A. Visual design weak points (VW-001 to VW-100)
| ID | Weak point to look for | Source | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| VW-001 | Squint test: nothing stands out when blurred | NNVH | Pass | Headline and blue button survive a blur at both sizes |
| VW-002 | More than 3 type sizes in one view | NNVH | Weak | 5 sizes on the page (16, 20, 25, 39, 59); max 4 in any one view |
| VW-003 | More than 2 elements made big | NNVH | Pass | Only the headline and search are big in the hero |
| VW-004 | Too many colours of similar value | NNVH | Pass | 1 blue, 1 green, neutrals, dark band |
| VW-005 | More than 3 contrast variations | NNVH | Weak | 8 text colours measured, incl. 3 greys on dark |
| VW-006 | Hierarchy carried by colour alone | NNVH | Pass | Size and weight also differ |
| VW-007 | Everything the same size and spacing (clutter) | NNVH | Pass | Fixed by the design review |
| VW-008 | Heading not closer to its content than to the section above | NNVH | Pass | 24px under headings, 64 to 96px between sections |
| VW-009 | Containers added where space alone would group | NNVH, RUI7 | Weak | Homepage quote form is a white card on grey with a second card beside it |
| VW-010 | Bright warm colour used for non-warnings | NNVH | Pass | Red only for serious |
| VW-011 | Hierarchy by size only, not weight and colour | RUI7 | Pass | Uses weight 600 and grey for secondary |
| VW-012 | Font weights under 400 for UI text | RUI7 | Pass | 400 and 600 only |
| VW-013 | Grey text on a coloured (dark) background | RUI7 | Weak | Hero hint and helper text are grey on navy (183,192,204), readable but flat |
| VW-014 | Shadows with big blur and no offset | RUI7, EK | Pass | No heavy shadows |
| VW-015 | Too many borders | RUI7 | Weak | Route rule, trust strip rule, card edges, footer rule |
| VW-016 | Small icons blown up | RUI7 | Pass | No large icons |
| VW-017 | A bland page with no accent detail | RUI7 | Weak | Below the hero, almost everything is grey text on white or light grey |
| VW-018 | Every button styled by meaning rather than priority | RUI7 | Pass | One main blue button per screen |
| VW-019 | Tertiary actions styled as buttons | RUI7 | Weak | "Copy these questions" and "Check the quote" are outlined buttons in the same view |
| VW-020 | Light coming from the wrong direction / no depth cues | EK | Pass | Flat, consistent |
| VW-021 | Design relies on colour before spacing works | EK | Pass | Works in greyscale |
| VW-022 | More than one or two hues | EK | Pass | Blue + status green |
| VW-023 | Cramped: too little white space | EK | Pass | Generous at 1440 |
| VW-024 | White space uneven: some sections airy, some cramped | EK | Weak | Trust strip is tight (32px) under a 128px hero |
| VW-025 | Text over images without contrast | EK | Pass | No text on the photo |
| VW-026 | Pure black or flat grey everywhere | EK | Pass | Tinted navy and greys |
| VW-027 | No visual on phones: first screen is text only | LT, JS | Fail | Photo is desktop-only; the phone's first screen is all text on navy |
| VW-028 | The page never shows the product (a real result) | JS, CXL | Fail | No picture of what a check looks like; only a link to try Wickes |
| VW-029 | Stock-looking or generated imagery | NNTR | Weak | Hero photo is generated (an interim, flagged in the handover) |
| VW-030 | Photo shows the end result, not the service happening | NNTR | Pass | Shows the moment of checking a quote |
| VW-031 | Only one image on a 4,500px page | JS | Fail | One photo, hidden on phones; every other section is text |
| VW-032 | Face gaze points away from the key content | LAWS | Pass | She looks at her phone, toward the page |
| VW-033 | Visual complexity too high at first sight | LT | Pass | Low complexity |
| VW-034 | Looks unlike its category (not prototypical) | LT | Pass | Reads as a UK consumer tool |
| VW-035 | Too many radius values | RUI7 | Weak | 4 radii (8, 12, 16, pill) |
| VW-036 | Input looks empty or broken | NNVH | Weak | Phone: a tall empty white box with the button inside, no placeholder; looks unfinished |
| VW-037 | Placeholder or interim content shipped | STAN | Weak | Generated photo; founder quote placeholder now replaced |
| VW-038 | Step markers don't connect the sequence | LAWS | Pass | Numbered route with a line |
| VW-039 | Status shown by colour alone | LAWS | Pass | "Done" text plus green dot |
| VW-040 | Similar items styled differently | LAWS | Pass | Route steps identical |
| VW-041 | Different functions styled the same | LAWS | Weak | "See an example" (try) and the nav links share the same link style as navigation |
| VW-042 | Main action style reused for other things | LAWS | Weak | Blue filled button appears twice: hero and closing search |
| VW-043 | No memorable signature element | LAWS | Pass | The 4-step route |
| VW-044 | Decoration with no purpose | LAWS | Pass | None found |
| VW-045 | Inconsistent left edge | NNVH | Pass | One container edge |
| VW-046 | Unbalanced layout: heavy left, empty right | NNVH | Weak | 1440: route notes and paying tips use the left half, right half empty |
| VW-047 | Section backgrounds alternate without meaning | NNVH | Weak | Navy, white, white, grey, white, navy, white, grey |
| VW-048 | Two dark bands compete | NNVH | Weak | Hero and "Find a checked builder" are both navy |
| VW-049 | Footer louder than content | NNVH | Pass | Quiet grey |
| VW-050 | Header taller than needed / logo inconsistent | NNVH | Pass | 64 to 72px, same logo everywhere |
| VW-051 | Typos or visual glitches | NNTR | Pass | None found |
| VW-052 | Inconsistent capitalisation | NNTR | Pass | Sentence case throughout |
| VW-053 | Crossed zeros make prices look like typos | NNTR | Weak | "£1Ø0" in the paying tips (finding 8, not chosen) |
| VW-054 | Long lines over 75 characters | NNVH | Pass | Checked |
| VW-055 | Text smaller than 16px for body | NNVH | Pass | Smallest 16px |
| VW-056 | Too much small grey text | NNVH | Pass | Cut in the design review |
| VW-057 | Links not underlined in body text | NNVH | Pass | Underlined |
| VW-058 | Weak signifiers: clickable things look flat | NNVH | Pass | Buttons and links obvious |
| VW-059 | Focus states missing | NNVH | Pass | 3px focus ring |
| VW-060 | Motion without purpose | NNVH | Pass | None |
| VW-061 | Page looks like a document, not a product | JS | Fail | Below the hero, 5 text sections with no visual proof or product view |
| VW-062 | Visual weight of the founder quote too low | CIAL | Weak | Quote in body text, no photo of Rais |
| VW-063 | Brand colour carries no meaning | NNTR | Pass | Blue means press, green fine |
| VW-064 | Dark design reads as cluttered for a calm service | NNTR | Pass | Navy only in two bands |
| VW-065 | Icons missing where scanning would help | NNSC | Weak | Trust strip and FAQ points have no visual markers |
| VW-066 | Visual rhythm repeats one block shape | NNVH | Weak | Most sections: heading + paragraph(s) + link, same shape |
| VW-067 | Grid columns don't line up between sections | NNVH | Pass | 12-column grid held |
| VW-068 | Uneven card heights side by side | NNVH | Weak | Quote card and questions card differ in height at 1440 |
| VW-069 | Elements touch the edge on phones | NNVH | Pass | 16px gutters |
| VW-070 | Tap targets under 44px | NNVH | Pass | Checked |
| VW-071 | Images not sharp at 2x | EK | Pass | 895w source |
| VW-072 | Photo crop loses the subject | EK | Pass | Face and quote kept |
| VW-073 | Visual tone doesn't match the job (calm, precise) | NNTR | Pass | Calm |
| VW-074 | Too many styles of emphasis (bold, colour, caps) | RUI7 | Pass | Bold only |
| VW-075 | Numbers in prose not emphasised where they matter | RUI7 | Weak | "56 common jobs", "£100" sit in plain body text |
| VW-076 | Long FAQ answers as plain lines with no visual anchor | NNVH | Weak | "Is it really free?" grid is 4 plain text blocks |
| VW-077 | Hero subheading as long as the headline | JS | Pass | 2 lines |
| VW-078 | Headline breaks badly | NNVH | Pass | Balanced |
| VW-079 | Section headings visually identical to sub-headings | NNVH | Pass | 39 vs 25px |
| VW-080 | Button text too small or light | NNVH | Pass | 20px, weight 600 |
| VW-081 | Search field and button visually disconnected | NNVH | Pass | One bordered unit |
| VW-082 | Helper text crowds the field | NNVH | Pass | One example line |
| VW-083 | Mixed alignments in a block | NNVH | Pass | Left throughout |
| VW-084 | Centered long text | NNVH | Pass | None |
| VW-085 | Footer link density too high on phones | NNVH | Weak | 4 groups, 19 links, small text on a 390 screen |
| VW-086 | Repeated element looks like a mistake | NNVH | Weak | Second search box at the end repeats the hero exactly |
| VW-087 | Visual end of page is weak (peak-end) | LAWS | Weak | Ends on a repeated search form, not a strong close |
| VW-088 | Proof elements styled like body text | CXL | Fail | No proof element exists to style |
| VW-089 | Quote attribution weaker than the quote | CIAL | Pass | Name, place, company number |
| VW-090 | No visual distinction between "you" content and "trades" content | NNSC | Pass | Trades band is separate |
| VW-091 | Colour contrast below 4.5:1 | NNVH | Pass | Runner: none |
| VW-092 | Non-text contrast below 3:1 | NNVH | Pass | Field edges pass |
| VW-093 | Inconsistent spacing scale | EK | Pass | 8px scale |
| VW-094 | Hero too tall, pushing everything below the fold | JS | Pass | CTA visible on phone first screen |
| VW-095 | Hero too short to feel confident | JS | Pass | Fine |
| VW-096 | Hint text uses the same style as legal text | RUI7 | Pass | Distinct |
| VW-097 | Quote and paying tips read as afterthoughts | NNVH | Weak | "Paying by bank transfer" block sits under the route with no heading |
| VW-098 | Interim state visible to a first-time visitor | STAN | Pass | Route shows "Done" only after a real check |
| VW-099 | Page feels longer than its content | KRUG | Weak | 4,499px for 1 main job and 2 side offers |
| VW-100 | Looks polished on desktop but plain on phones | LT | Fail | Phone loses the photo, the side card and the layout variety: a long text scroll |

## Part B. Hierarchy, structure, connection, trust, offer and framing (HW-001 to HW-100)
| ID | Weak point to look for | Source | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| HW-001 | Headline is a slogan, not a description | JS | Pass | "Check your builder's official record before you pay." says what it does |
| HW-002 | Headline read alone doesn't say what you sell | JS, CXL | Pass | It does |
| HW-003 | No hook: no bold claim or objection handled | JS | Weak | No objection in the hero ("Reviews can be bought" sits below it) |
| HW-004 | Subheading doesn't make the claim believable | JS | Pass | Lists the 3 things you'll see |
| HW-005 | No number in the hero | CXL | Fail | No proof number near the headline |
| HW-006 | Value proposition fails "who is it for" | CXL | Pass | "Free for UK homeowners" |
| HW-007 | Value proposition fails "why you, not the alternative" | CXL, DUN | Weak | The alternative (reviews, asking around, Checkatrade) is named only in the strip below |
| HW-008 | Unproven superlatives | CXL | Pass | None |
| HW-009 | Category words buyers don't use | CXL | Pass | Plain words |
| HW-010 | Five-second test: what, for whom, why | CXL | Untested | Needs 5 real people |
| HW-011 | Status quo not treated as the competitor | DUN | Weak | Doesn't say what happens if you don't check |
| HW-012 | Dream outcome not stated | HZ | Weak | Outcome implied ("before you pay") but not the dream ("hire with confidence, keep your deposit safe") |
| HW-013 | Perceived likelihood of success low (no proof it works) | HZ | Fail | No examples of what checks caught, no counts |
| HW-014 | Time delay not shown | HZ | Pass | "In seconds" |
| HW-015 | Effort not shown as low | HZ | Pass | "Type their name", "Free. No sign-up" |
| HW-016 | Risk reversal missing | HZ | Pass | Free, anonymous, no sign-up |
| HW-017 | Loss framing absent where losses are the fear | TK | Weak | "Before you pay" hints at loss; no concrete stake (deposits lost to rogue traders) |
| HW-018 | No anchor for what's at stake | TK | Fail | No sourced figure for typical deposit or losses |
| HW-019 | Gain framing used where people fear loss | TK | Pass | Copy is about avoiding a bad payment |
| HW-020 | Free offer feels too good to be true | HZ | Pass | "Free for you. Here's how we're paid." answers it |
| HW-021 | Attention ratio above 1:1 on the main job | OG | Weak | 3 offers on one page: check a builder, check a quote, get quotes |
| HW-022 | Competing offers given equal weight | OG | Weak | Quote checker gets a full section with its own form |
| HW-023 | No encapsulation around the main action | OG | Pass | Search is its own unit |
| HW-024 | No directional cue to the main action | OG | Pass | Headline leads straight into the field |
| HW-025 | Main action repeated without new reason | OG | Weak | Closing search repeats the hero with no new reason |
| HW-026 | Navigation order contradicts the main job | NNIA | Fail | First nav item is "Get checked quotes"; the page's job is checking a builder |
| HW-027 | Made-up navigation labels | NNIA | Pass | Plain labels |
| HW-028 | Hidden navigation on phones with nothing visible | NNIA | Weak | Phone shows only "Menu"; the main action isn't in the header there |
| HW-029 | Too many navigation techniques | NNIA | Pass | Header, footer, in-page links |
| HW-030 | Category pages missing for main offers | NNIA | Pass | /check, quote checker, /brief exist |
| HW-031 | Low information scent: vague link labels | NNSC | Pass | Specific labels |
| HW-032 | Links with no summary to say what's behind them | NNSC | Pass | Route steps each explain |
| HW-033 | Context given too late: big image, little text | NNSC | Pass | Text first |
| HW-034 | Same idea in several places (polyhierarchy) | NNIA | Weak | Quote checking appears in route step 1, step 2 and its own section |
| HW-035 | Page doesn't connect to the next step after a result | NNSC | Pass | Answer shows under the search with next steps |
| HW-036 | Sections don't refer back to the main promise | JS | Weak | "Find a checked builder" band doesn't tie back to checking |
| HW-037 | Each feature lacks its objection | JS | Weak | Route steps state features, not the worries they settle |
| HW-038 | No running narrative from hero to end | JS | Weak | Hero (check) > route (4 checks) > quote > free > quotes > check: loops back |
| HW-039 | Features not ordered by importance | JS | Pass | Route order is the hiring order |
| HW-040 | Trust: design quality | NNTR | Pass | Clean and consistent |
| HW-041 | Trust: up-front disclosure of costs | NNTR | Pass | Free; how Hobwell is paid |
| HW-042 | Trust: contact details hard to find | NNTR | Weak | Only in the footer; no phone/WhatsApp in the header or hero |
| HW-043 | Trust: content looks thin | NNTR | Pass | Guides and tools linked |
| HW-044 | Trust: not connected to the rest of the web | NNTR | Fail | No independent reviews, press or partner logos |
| HW-045 | Trust: only shows one kind of customer | NNTR | Pass | Homeowners, any builder |
| HW-046 | Trust: gates content behind sign-up | NNTR | Pass | No gate |
| HW-047 | Trust: no real people visible | STAN | Weak | Founder named, no photo |
| HW-048 | Trust: company details missing | STAN | Pass | Footer: company number, office |
| HW-049 | Trust: claims not linked to evidence | STAN | Pass | Companies House, HMRC, Ofcom linked |
| HW-050 | Trust: dates and freshness not shown | STAN | Pass | "Never more than a day old" |
| HW-051 | Social proof absent | CIAL | Fail | No usage numbers, reviews or testimonials from homeowners |
| HW-052 | Authority not shown | CIAL | Pass | Official registers named |
| HW-053 | Reciprocity: value before ask | CIAL | Pass | Free check first |
| HW-054 | Commitment: no small first step | CIAL | Pass | Type a name |
| HW-055 | Liking: no human voice | CIAL | Pass | Founder quote, plain voice |
| HW-056 | Unity: local identity not used | CIAL | Weak | "Hiring in High Wycombe?" in small text only |
| HW-057 | Fake urgency or scarcity | CIAL | Pass | None |
| HW-058 | First impression: cluttered first screen | LT | Pass | Clean |
| HW-059 | First screen doesn't show the page continues | KRUG | Pass | Strip peeks in on phone |
| HW-060 | Self-evident? Users must think what to do | KRUG | Pass | One field, one button |
| HW-061 | Happy talk: words that say nothing | KRUG | Pass | Little filler |
| HW-062 | Instructions that nobody reads | KRUG | Pass | One example line |
| HW-063 | The page tries to do every job | KRUG | Weak | Check, quote check, get quotes, trades link |
| HW-064 | Hick's law: too many choices at a decision point | LAWS | Pass | Hero has one |
| HW-065 | Goal-gradient: no sense of progress | LAWS | Pass | Route shows done steps |
| HW-066 | Peak-end: weak ending | LAWS | Weak | Ends with a repeated form |
| HW-067 | Serial position: key info buried in the middle | LAWS | Weak | "How we're paid" (a top objection) is 4th of 6 sections |
| HW-068 | Jakob's law: unfamiliar patterns | LAWS | Pass | Familiar |
| HW-069 | Proof doesn't match the claim | CXL | Weak | Claim "see if a director has been banned": no example shown |
| HW-070 | Booster offers hidden | CXL | Pass | Free, anonymous in the hero |
| HW-071 | Message doesn't match the ad/search that brought people | OG | Untested | Needs Search Console queries vs headline |
| HW-072 | Page title and headline say different things | OG | Pass | Same promise |
| HW-073 | Meta description doesn't sell the click | CXL | Pass | Specific |
| HW-074 | Objections unanswered: "is this legal/allowed?" | JS | Weak | Not said that checking is legal and they're never told (only "never knows it was you") |
| HW-075 | Objection: "will it work for a sole trader?" | JS | Pass | Trust strip answers |
| HW-076 | Objection: "is the data accurate?" | JS | Pass | Sources and freshness |
| HW-077 | Objection: "what's the catch?" | JS | Pass | How we're paid |
| HW-078 | Objection: "what do I do if it's bad?" | JS | Weak | Not on the homepage before searching |
| HW-079 | Example result not shown before input | CXL | Weak | Example is a click away, not visible |
| HW-080 | Visitor can't picture the result | JS | Fail | No preview of a result |
| HW-081 | Headings don't scan as a story | KRUG | Weak | 4 of 5 section headings start with "Check" or "Find" |
| HW-082 | Sub-sections can't be understood out of order | NNSC | Pass | Each stands alone |
| HW-083 | Trades content distracts homeowners | NNIA | Pass | Only in nav and footer |
| HW-084 | Footer is the only map of the site | NNIA | Pass | Header nav too |
| HW-085 | Breadcrumb or "where am I" missing | NNIA | Pass | Homepage |
| HW-086 | Site feels like separate tools, not one service | NNIA | Weak | Check, quote checker and quotes each look like separate products |
| HW-087 | No bridge from one tool to the next | NNSC | Pass | Route links them |
| HW-088 | Local pages not reachable from home | NNIA | Weak | Only one small link (High Wycombe) |
| HW-089 | Tone shifts between sections | KRUG | Pass | One voice |
| HW-090 | Numbers inconsistent across the page | STAN | Pass | Consistent |
| HW-091 | Example uses a well-known brand as if it were a builder | STAN | Pass | Wickes is labelled as the example |
| HW-092 | Social proof is invented or vague ("trusted by thousands") | CXL | Pass | None invented |
| HW-093 | Positioning vs alternatives unclear (Checkatrade, Google reviews) | DUN | Weak | Comparison pages exist but aren't linked from home |
| HW-094 | Best-fit customer not named | DUN | Pass | Homeowners about to pay a builder |
| HW-095 | Unique value not in the headline | CXL | Weak | "Official record" is unique; "reviews can be bought" contrast is outside the hero |
| HW-096 | Free-ness not explained (how you make money) early | NNTR | Weak | Answered, but 4th section |
| HW-097 | Trust signals placed far from the action | BAY | Weak | Trust strip is below the hero, not next to the field |
| HW-098 | No reassurance where data is entered | BAY | Pass | "The builder never knows it was you" |
| HW-099 | Page asks for trust without earning it first | STAN | Pass | Free check first |
| HW-100 | No measurement of what works | OG | Weak | Custom events not counted on Hobby; page views only (MEASURES.md) |

## Totals
Visual (A): Pass 65, Weak 29, Fail 6. Hierarchy, structure, trust and offer (B): Pass 60, Weak 31, Fail 7, Untested 2.

## The weak points grouped (what to fix, ranked by impact)
1. No proof, no picture of the result (VW-028, VW-061, VW-088, HW-005, HW-013, HW-051, HW-069, HW-079, HW-080):
   show a real example result under the search (Wickes, labelled as an example) and one real usage number from the
   database (checks this month), never invented.
2. The phone page is a long text scroll (VW-027, VW-031, VW-100, VW-066): the result preview from 1 doubles as the
   phone's visual; add the founder photo once Rais sends one.
3. The offer isn't framed against the alternative or the stakes (HW-003, HW-007, HW-011, HW-017, HW-018, HW-095):
   move "Reviews can be bought. Official records can't." into the hero; one sourced fact about what's at stake.
4. Three offers compete (HW-021, HW-022, HW-034, HW-063, HW-086): the quote checker section becomes a short
   route-linked block; "get quotes" stays as one closing line.
5. Navigation contradicts the page's job (HW-026, HW-028): "Check a builder" first; on phones show it next to Menu.
6. Weak ending and loops (VW-086, VW-087, HW-025, HW-038, HW-066, HW-067): one strong close that ties back to the
   promise; "How we're paid" earlier.
7. Not connected to the rest of the web (HW-044, HW-093): link the comparison pages; add independent reviews only when
   real ones exist (Rais).
8. Smaller visual polish (VW-005, VW-013, VW-015, VW-017, VW-035, VW-036, VW-047, VW-048, VW-068, VW-075, VW-076,
   VW-085, VW-097): fewer greys on navy, one radius family, a clearer empty search field on phones, headed paying tips.


## Applied 31 Dec 2026 (Rais: "do what you recommend and those sources")
1. Proof and a picture of the result: new "What you'll see in seconds" section right under the hero: an example check
   of a made-up company, labelled as one (rows and badge as on real checks), "See a real one: Wickes Building
   Supplies" runs a real check in place, and the trust points beside it. Real usage number: /api/check/count counts
   company checks in the last 30 days (lib/check/demand.ts siteLookupCount); the homepage shows "N builders checked
   on Hobwell in the last 30 days" only from 100. Today it is 28, so the line is hidden. Never invented.
2. Phones: the example card is the phone's first picture of the product, straight after the hero. Founder photo: needs Rais.
3. Framing: "Reviews can be bought. Official records can't." now opens the hero's lead. Stakes (added after the
   primary source was found and read): "1 in 7 home improvement complaints involves a scam or rogue trader. That's
   5,230 of 36,534 complaints to the Citizens Advice Consumer Service, July 2024 to June 2025", linked to Citizens
   Advice's press release of 11 August 2025 (citizensadvice.org.uk/about-us/media-centre/press-releases/
   shoddy-tradeswork-is-sparking-more-than-700-complaints-a-week-says-citizens/). Figures checked against its notes to
   editors. A "38,356 in 2025" figure seen in search summaries is NOT on that page and is not used.
4. One job per page: the homepage quote form section is gone (the quote checker has the same paste box, upload and
   questions); route step 1 links to it. "Get checked quotes" is one closing line.
5. Navigation: "Check a quote" before "Get checked quotes" (homepage and every new-design page); the "Check a builder"
   button stays visible next to Menu on phones.
6. Ending: "Free for you. Here's how we're paid." moved up, straight after the route; the dark "Find a checked
   builder" band and the repeated ending are now one closing section: "Check them before you pay a deposit." with the
   quotes and local-register lines under it. Paying tips got a heading ("When you pay").
7. Not done: the comparison pages (Checkatrade, MyBuilder, Bark alternatives) were merged into For trades at launch,
   so there is no homeowner comparison page to link (site map: no new pages). Independent reviews: only once real.
Checks: types pass; all 4 runner scripts at 7 sizes on the homepage: no fails. Example button tested (real Wickes
check shown in place). No console errors. Page 4,499px to about 4,100px tall at 1440.

## Group 8 applied 31 Dec 2026 (Rais: "Do the group 8 polish")
- VW-013: muted text on navy is now tinted to the band's hue (#B8C5D8, 10.0:1, was neutral #B7C0CC at 9.5:1), and
  emphasised words in a dark lead ("Reviews can be bought. Official records can't.") are full strength (RUI7).
- VW-036: on phones the search is a field with its own edge plus a full-width button, not one tall empty white box;
  error state (3px red edge) and focus ring moved to the field. On navy the blue button gets a light-blue edge so it
  meets 3:1 against the band (WCAG 1.4.11: was 2.87:1 once it sat directly on navy).
- VW-075: "56 common jobs" in bold. VW-076: each "Is it really free?" answer starts with a bold one-word answer.
- Already fixed by groups 1 to 6: VW-048 (second navy band gone), VW-068 (side-by-side quote cards gone), VW-097
  (paying tips headed), VW-047 (bands now navy, white, white, grey, white).
- Reviewed, no change: VW-035 radii (16 outer, 8 inner on a 8px-padded box follows the nested-radius rule; pills are
  for circles and badges); VW-015 borders (route line and footer rule only now); VW-085 footer (2 columns on phones,
  all links 44px tall); VW-005 (the dark band uses 2 text colours; the page-wide 8 includes status colours).
- Runner: colour.js C-012 now measures the field inside a search box that draws no edge of its own (phones), since the
  field is then the visible control; before, the phone field wasn't measured at all.
Checks: types pass; 4 runner scripts at 7 sizes: homepage and quote checker no fails. /check (W-061 placeholder,
L-075) and the company page (W-048, W-019, a tap target) items were there before today: for the C2 pass.
