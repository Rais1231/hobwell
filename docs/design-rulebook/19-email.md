# 19. Email and notifications

100 rules. S = scriptable, R = review. Sources: NOTIFY (GOV.UK Notify and the Service Manual on emails and texts),
LITMUS (Litmus guides), RGE (Really Good Emails), CM (Campaign Monitor), MC (Mailchimp style guide), GMAIL (Gmail and
Yahoo sender requirements, 2024), RFC (RFC 8058 one-click unsubscribe, RFC 2369), ICO (PECR), APPLE/MAT (push
notification guidelines), NN (notification usability), WCAG.

## Why and when
- N-001 | Send only what the person asked for or truly needs | NOTIFY, ICO | R
- N-002 | Each message has one purpose | NOTIFY | R
- N-003 | Send at the moment it's useful (a change, a deadline) | NN | R
- N-004 | Don't send more often than promised | ICO | R
- N-005 | Say at sign-up exactly what they'll get and how often | ICO, NOTIFY | R
- N-006 | Confirm sign-ups (double opt-in) | ICO, CM | R
- N-007 | Transactional and marketing messages kept separate | ICO | R
- N-008 | No marketing without consent (PECR soft opt-in rules aside) | ICO | R
- N-009 | Let people choose channels (email, WhatsApp, text) where you can | NN | R
- N-010 | Stop as soon as asked | ICO | R

## Deliverability
- N-011 | SPF, DKIM and DMARC set for the sending domain | GMAIL | S
- N-012 | One-click unsubscribe header on subscription emails | GMAIL, RFC | S
- N-013 | Unsubscribe processed within 2 days (Gmail asks for this) | GMAIL | R
- N-014 | Spam complaints kept under 0.3% | GMAIL | R
- N-015 | Send from a real, consistent address people recognise | LITMUS | S
- N-016 | A reply-to that a person reads | NOTIFY | S
- N-017 | Plain-text version with every HTML email | LITMUS | S
- N-018 | Avoid spammy words and all-caps subjects | LITMUS | R
- N-019 | Warm up new domains gradually | CM | R
- N-020 | Remove bounces | CM | S

## Subject and preview
- N-021 | Subject says what happened, specifically | NOTIFY, MC | R
- N-022 | Put the most important words first (phones cut subjects short) | LITMUS | R
- N-023 | About 40 characters for subjects on phones | LITMUS | S
- N-024 | Preheader adds new information, not "view in browser" | LITMUS | S
- N-025 | Flag urgency only when it's real | NOTIFY | R
- N-026 | No clickbait | MC | R
- N-027 | Sender name is the brand people know | LITMUS | S
- N-028 | Consistent subject patterns so people recognise alerts | NOTIFY | R
- N-029 | Avoid "Re:" or "Fwd:" tricks | GMAIL | R
- N-030 | Test subjects on real inboxes | LITMUS | R

## Content
- N-031 | Lead with the change or the action needed | NOTIFY | R
- N-032 | Short paragraphs, plain words | NOTIFY, MC | R
- N-033 | One main button with a clear verb | RGE | R
- N-034 | Say why they're getting this | NOTIFY, ICO | S
- N-035 | Name the thing it's about (company name and number) | NOTIFY | R
- N-036 | Tell them what to do next, especially if it's serious | NOTIFY | R
- N-037 | Point to independent help (Citizens Advice) where relevant | NOTIFY | R
- N-038 | Don't put sensitive data in the email | NOTIFY, ICO | R
- N-039 | Links go to pages that work on phones | LITMUS | R
- N-040 | Show the date the information was true | NOTIFY | R

## Design
- N-041 | Single column, 600px wide or less | LITMUS | S
- N-042 | Body text 16px or more | LITMUS | S
- N-043 | Works with images off (alt text, live text) | LITMUS | S
- N-044 | Works in dark mode | LITMUS | R
- N-045 | Buttons at least 44px tall, made of HTML, not images | LITMUS | S
- N-046 | Contrast 4.5:1 | WCAG | S
- N-047 | Semantic structure for screen readers (lang, headings, role="article") | LITMUS, WCAG | S
- N-048 | Brand consistent with the website | RGE | R
- N-049 | Small file size (Gmail clips over 102 KB) | LITMUS | S
- N-050 | Test in Gmail, Outlook and Apple Mail | LITMUS | R

## Unsubscribe and preferences
- N-051 | Unsubscribe link visible, not hidden | ICO | S
- N-052 | One click, no login | GMAIL | R
- N-053 | A plain visit to the link must not change anything; confirm with a button (mail scanners open links) | RFC | R
- N-054 | The one-click header uses POST | RFC | S
- N-055 | Confirm the unsubscribe on screen | NOTIFY | R
- N-056 | Offer "fewer" as well as "none" where it fits | CM | R
- N-057 | Delete the data you no longer need | ICO | R
- N-058 | Never re-subscribe without asking | ICO | R
- N-059 | Unsubscribe from one alert doesn't stop others unexpectedly | NN | R
- N-060 | Keep a record of consent | ICO | R

## Confirmation and transactional
- N-061 | Send the confirmation immediately | NOTIFY | R
- N-062 | Say what happens next and when | NOTIFY | R
- N-063 | Confirmation links expire, and say when | NOTIFY | R
- N-064 | A confirmation link opened by a scanner must not confirm by itself (ideally a button) | RFC | R
- N-065 | Make it clear if no action is needed | NOTIFY | R
- N-066 | Reference numbers people can quote | NOTIFY | R
- N-067 | Don't bury the important line under branding | RGE | R
- N-068 | Reassure about money and safety in plain words | NN | R
- N-069 | Include a way to get help | NOTIFY | R
- N-070 | Same voice as the website | MC | R

## Other channels
- N-071 | WhatsApp messages only with opt-in and template rules | META | R
- N-072 | Texts: short, sender clear, no links unless needed | NOTIFY | R
- N-073 | Push: ask permission at a meaningful moment, not on arrival | APPLE, NN | R
- N-074 | Push messages must be useful alone | MAT | R
- N-075 | Respect quiet hours | MAT | R
- N-076 | Group related notifications | MAT | R
- N-077 | Let people turn off each type | APPLE | R
- N-078 | Don't duplicate the same alert across channels | NN | R
- N-079 | Message history people can find later | NN | R
- N-080 | Clear opt-out on every channel | ICO | R

## Measurement
- N-081 | Track delivery, bounces and complaints | CM | S
- N-082 | Open rates are unreliable since Apple Mail privacy; measure clicks and actions | LITMUS | R
- N-083 | Track unsubscribes per message type | CM | R
- N-084 | Ask for feedback occasionally | NOTIFY | R
- N-085 | Review templates every few months | NOTIFY | R
- N-086 | Monitor sending failures and alert the team | NOTIFY | S
- N-087 | Log what was sent (without the content if sensitive) | ICO | S
- N-088 | Test emails end to end before launch | NOTIFY | R
- N-089 | Seed test inboxes on major providers | LITMUS | R
- N-090 | Measure the action the email asked for | CM | R

## Respect
- N-091 | Never use fear to drive clicks | MC | R
- N-092 | Don't send at night unless urgent | NN | R
- N-093 | Don't track more than needed | ICO | R
- N-094 | No hidden tracking pixels without disclosure | ICO | R
- N-095 | Write like a person, sign as a team | MC | R
- N-096 | Reply to replies | NOTIFY | R
- N-097 | Avoid jargon in subject lines | NOTIFY | R
- N-098 | Personalise only with data they gave you | ICO | R
- N-099 | Accessibility checked on every template | WCAG | S
- N-100 | Keep the list clean: remove people who never engage | CM | R
