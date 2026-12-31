# 15. Enhancing what the site does: functionality and experience

100 rules from sources on making a product work better, not just look right. S = scriptable, R = review.
Sources: NORMAN (Don Norman, The Design of Everyday Things), NIELSEN (10 usability heuristics), TOG (Bruce
Tognazzini, First Principles of Interaction Design), COOPER (Alan Cooper, About Face), KRUG, FOGG (BJ Fogg Behavior
Model, Tiny Habits), EYAL (Nir Eyal, Hooked), JTBD (Christensen, Competing Against Luck; Bob Moesta), LUKEW (Luke
Wroblewski, Web Form Design, Mobile First), BAY (Baymard), LAWS (Laws of UX), SIERRA (Kathy Sierra, Badass), WALTER
(Aarron Walter, Designing for Emotion), SAFFER (Dan Saffer, Microinteractions), PLG (Wes Bush, Product-Led: time to
value), GOV (GOV.UK patterns), MAT (Material), NN.

## Jobs and outcomes
- E-001 | Design for the job the visitor hires the page to do ("help me not lose my deposit"), not for features | JTBD | R
- E-002 | Know the struggling moment that brings them (a quote in hand, a deposit asked for) and meet it | JTBD | R
- E-003 | Make the user better at their goal, not just satisfied with the tool (make them "badass") | SIERRA | R
- E-004 | Time to value: the first useful answer in as few steps as possible | PLG, FOGG | S
- E-005 | Let people try the real thing before any commitment | PLG, FOGG | R
- E-006 | Remove every step that isn't needed for the job | COOPER, KRUG | R
- E-007 | Each screen has one primary job | COOPER, NN | R
- E-008 | Support the whole journey: before, during and after the core task | JTBD, GOV | R

## Behaviour (motivation, ability, prompt)
- E-009 | Behaviour happens when motivation, ability and a prompt meet at the same moment | FOGG | R
- E-010 | Raise ability first: make the action easier rather than pushing motivation | FOGG | R
- E-011 | Put the prompt where motivation is highest (right after a worrying result) | FOGG, EYAL | R
- E-012 | Start tiny: a first step anyone can do in seconds | FOGG | R
- E-013 | Celebrate progress so people feel successful (a small "done") | FOGG, SIERRA | R
- E-014 | Goal gradient: people speed up as they near the end; show how close they are | LAWS | R
- E-015 | Zeigarnik: unfinished tasks are remembered; show what's left | LAWS | R
- E-016 | External triggers (an email alert) bring people back when it matters | EYAL | R
- E-017 | Investment: something the user leaves (a watch) makes returning worthwhile | EYAL | R
- E-018 | Variable reward only where honest; never manipulate | EYAL, CMA | R

## Feedback, mapping and control (Norman, Nielsen)
- E-019 | Visibility of system status: always show what's happening | NIELSEN | R
- E-020 | Immediate feedback for every action (under 100 ms to acknowledge) | NORMAN, NIELSEN | S
- E-021 | Feedforward: say what will happen before they act | NORMAN, GOV | R
- E-022 | Natural mapping: controls sit next to what they affect | NORMAN | R
- E-023 | Constraints prevent errors before they happen | NORMAN, NIELSEN | R
- E-024 | Signifiers make the possible actions obvious | NORMAN | R
- E-025 | User control: undo, back and "start again" always available | NIELSEN, TOG | R
- E-026 | Consistency with platform conventions (back button, links, forms) | NIELSEN | R
- E-027 | Recognition over recall: show options, don't make people remember | NIELSEN | R
- E-028 | Flexibility: shortcuts for the experienced (paste a number, press Enter) | NIELSEN | R
- E-029 | Help people recognise, diagnose and recover from errors | NIELSEN | R
- E-030 | Help and documentation in context, not on a separate page | NIELSEN, GOV | R

## Anticipation and defaults (Tognazzini, Cooper)
- E-031 | Anticipate what the user needs next and offer it | TOG | R
- E-032 | Smart defaults cut effort; choose the most common case | COOPER, LUKEW | R
- E-033 | Never lose the user's work (keep input after errors and on back) | TOG, COOPER | S
- E-034 | Keep state across the visit so people can pick up where they left off | TOG | R
- E-035 | Don't make the user wait for things they don't need yet | TOG | R
- E-036 | Latency reduction: start work early (prefetch, suggest as they type) | TOG, VITALS | S
- E-037 | Fitts: important targets big and close to where the hand already is | LAWS, TOG | S
- E-038 | Hick: fewer, clearer choices speed decisions | LAWS | R
- E-039 | Tesler: the system absorbs complexity so the user doesn't have to | LAWS | R
- E-040 | Postel: accept input in any reasonable format (spaces, dashes, lower case) | LAWS, LUKEW | S

## Search and input
- E-041 | Search accepts names, numbers and phone numbers in one box | BAY, LUKEW | S
- E-042 | Suggestions appear after 2 characters and are keyboard-navigable | BAY | S
- E-043 | Highlight the part of a suggestion the user didn't type | BAY | S
- E-044 | No-results states offer the next best route | BAY, NN | R
- E-045 | Spelling tolerance and partial matches | BAY | R
- E-046 | Inputs use the right keyboard on phones (inputmode, enterkeyhint) | LUKEW | S
- E-047 | Autocomplete attributes on personal fields | LUKEW, WCAG | S
- E-048 | Paste-friendly: long text, numbers with spaces | LUKEW | S
- E-049 | Inline validation after the field, not while typing | LUKEW, BAY | R
- E-050 | Labels above fields, one column | LUKEW | S

## Results that people can act on
- E-051 | Lead the result with the verdict, then the reasons | NN, GOV | R
- E-052 | Explain every result in plain words and what to do about it | GOV, NN | R
- E-053 | Show the source and date of each fact | STAN, GOV | R
- E-054 | Make the result easy to share with a partner (link, WhatsApp) | JTBD, EYAL | R
- E-055 | Make the result easy to keep (print, save, email to yourself) | TOG, OPQ | R
- E-056 | Offer the next step that fits the result (fine → next check; serious → what to ask) | FOGG, JTBD | R
- E-057 | Show progress across related tasks (check 3 of 4 done) | LAWS | R
- E-058 | Let people compare (two builders, two quotes) | JTBD, BAY | R
- E-059 | Allow follow-up over time (watch, reminders) | EYAL | R
- E-060 | Don't hide the full detail; link to it | NN | R

## Microinteractions and motion
- E-061 | Every microinteraction: trigger, rules, feedback, loops (Saffer) | SAFFER | R
- E-062 | Motion explains change (what appeared, where it came from) | MAT, SAFFER | R
- E-063 | Loading states say what's being done ("Checking Wickes…") | SAFFER, NN | R
- E-064 | Success states are noticeable but calm | SAFFER, WALTER | R
- E-065 | Respect reduced motion | WCAG | S
- E-066 | Keep focus where the user expects after something changes | WCAG, GOV | S
- E-067 | Announce changes to screen readers (live regions) | WCAG | S

## Emotion and personality
- E-068 | Functional, reliable, usable, then pleasurable (Walter's hierarchy) | WALTER | R
- E-069 | A recognisable personality in small moments (confirmations, empty states) | WALTER, MC | R
- E-070 | Reduce anxiety at the decision point with reassurance and control | WALTER, NN | R
- E-071 | Surprise and delight only after the basics work | WALTER | R

## Mobile and context
- E-072 | Design for one-handed use: main actions in thumb reach | LUKEW | R
- E-073 | Keep the main action visible as people scroll (a sticky bar) when the page is long | LUKEW, BAY | R
- E-074 | Work on flaky connections: clear errors, retry, no lost input | LUKEW, GOV | R
- E-075 | Use device features when they help (share sheet, call, WhatsApp) | LUKEW | R
- E-076 | Installable and fast on return visits (PWA) when people come back often | VITALS | R

## Content that works
- E-077 | Answer the next question before it's asked (FAQ at the point of doubt) | NN, BAY | R
- E-078 | Show real examples of the output | NN, FOGG | R
- E-079 | Explain how it works in 3 steps or fewer | NN, KRUG | R
- E-080 | Every section ends with a clear next action | NN, FOGG | R
- E-081 | Don't send people away for something the page can do in place | KRUG, TOG | R
- E-082 | Links to deeper help where the question arises (guides, how we read records) | NN | R

## Accessibility as quality
- E-083 | Everything works by keyboard alone, in a sensible order | WCAG | S
- E-084 | Works with screen readers: names, roles, states | WCAG | S
- E-085 | Works at 400% zoom and with large text | WCAG | S
- E-086 | Plain language helps everyone, including people with cognitive impairments | GOV, WCAG | R
- E-087 | Time limits: none, or adjustable | WCAG | S

## Measure and improve
- E-088 | Instrument the core task end to end | HEART | S
- E-089 | Watch real sessions or tests to see where people struggle | NN, KRUG | R
- E-090 | Change one thing at a time and measure it | CXL | R
- E-091 | Fix the biggest drop-off first | CXL, BAY | R
- E-092 | Ask one short question at the right moment (was this useful?) | GOV, NN | R

## Reliability
- E-093 | The core task works even when a dependency is slow or down (fallbacks) | GOV, TOG | R
- E-094 | Errors say what happened and what to do next, never a dead end | NIELSEN, GOV | R
- E-095 | Protect against double submits and repeated taps | BAY | S
- E-096 | Rate limits are friendly ("try again in a minute"), not cryptic | GOV | R
- E-097 | The back button returns to the same place and state | NIELSEN, TOG | R
- E-098 | Deep links work: a shared result opens the same result | TOG | R
- E-099 | Graceful degradation without JavaScript for the core path | GOV | R
- E-100 | Monitor the core task in production and alert on failure | GOV | S
