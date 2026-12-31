# Run: ten more angles, plus page types and our business (31 December 2026)

Rais asked for 100 rules for each of the 10 extra angles, and to build what they most strongly recommend. While that
was running he added: rules for building the other pages (what each page type should include) and rules specific to
our kind of business. Rules written from the named sources' published guidance (no new web research this run, except
where noted in earlier runs). Rulebook now 2,716 rules in 29 chapters.

| Chapter | Angle | IDs |
| --- | --- | --- |
| 18 | Search and SEO | G-001 to G-100 |
| 19 | Email and notifications | N-001 to N-100 |
| 20 | Brand identity and logo | B-001 to B-100 |
| 21 | The trades side (two-sided marketplace) | K-001 to K-100 |
| 22 | Showing the record (data display) | D-001 to D-100 |
| 23 | Ethics, deceptive patterns, inclusive design | Q-001 to Q-100 |
| 24 | Experimentation with low traffic | X2-001 to X2-100 |
| 25 | Support and help content | H2-001 to H2-100 |
| 26 | Acquisition and landing pages | L2-001 to L2-100 |
| 27 | Security and privacy in depth | Z-001 to Z-100 |
| 28 | What each kind of page should include | Y-001 to Y-100 |
| 29 | Our business: checking builders in the UK | O-001 to O-100 |

## Built (the strongest recommendations that applied now)

### Emails (chapters 19 and 27): safe links and one-click unsubscribe
Found: every unsubscribe link and the two confirmation links acted on a plain visit. Mail scanners (Outlook Safe
Links, Gmail previews, antivirus) open every link in an email, so people could be unsubscribed, or signed up, without
pressing anything (N-053, N-064, Z-034, Z-035, RFC 8058). Fixed in all 8 routes:
- Opening the link now shows one button ("Stop the emails", "Start watching", "Turn reminders on"); the change
  happens only on the button's POST. Routes: company-alerts (confirm, unsubscribe), date-reminders (confirm,
  unsubscribe), reminders, planning, job-alerts and doorstep alerts (unsubscribe).
- Company alert emails now carry `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  (Gmail and Yahoo sender rules, N-012, Z-093), so mail apps show their own Unsubscribe button. `sendEmail` accepts an
  `unsubscribeUrl` so the other alert emails can add it too.
- Tested: each GET shows the button page; each POST with a dummy token gives the existing "already stopped" or
  "link expired" page. Type check passes for every changed file.

### Security (chapter 27)
- `/.well-known/security.txt` with a contact (Z-086, RFC 9116). It was a 404.

### Our business (chapter 29) on the homepage
- Check 4 is now "ID, insurance and registrations": "ask to see them, plus Gas Safe or an electrical scheme for gas or
  electrical work" (O-008, O-051, O-052).
- After the bank-details line: "Paying more than £100? A credit card gives you extra protection under Section 75 if
  the job goes wrong." (O-006, Citizens Advice).

### Search (chapter 18)
- Title now carries the search words: "Hobwell: check a builder’s official record before you pay" (G-014, 57
  characters). Conflict recorded: Moz puts the brand last (G-022), but NN/g's homepage rule puts the company name
  first (I-036); the homepage-specific rule wins, inner pages put the brand last.

## Decisions recorded, not changed
- **Brand (chapter 20):** the sources on distinctive assets (Sharp, Romaniuk: B-012, B-017) say keep recognised
  assets for years. So the "h." mark and favicon stay; only the browser colour moved to the new palette. If the colour
  of the mark changes, change it everywhere at once (B-056, B-099). This overrides A-091 from chapter 17.
- **Experiments (chapter 24):** at about 2 checks a day, no A/B tests (X2-001, X2-081); use the 5-homeowner test and
  the before/after baseline, and say it isn't a controlled test (X2-083).
- **Landing pages (chapter 26):** paid ads should land on a focused page that repeats the ad's words, not the homepage
  (L2-007, L2-011, L2-091). Build one when ads run.

## Ranked upgrades for the next pages (from 18 to 29)
1. **Check result page** to the chapter 28 list: verdict first, filing timeline (D-081), share, print, watch, report a
   mistake, the company's own view (Y-007 to Y-016).
2. **Remaining alert emails** get the one-click header (add `unsubscribeUrl` where they're sent).
3. **Trade pages**: which registration applies, typical prices with sources, red flags (Y-039 to Y-044, O-051 to O-060).
4. **Contact page**: reply times (Rais to set), fraud and dispute signposts, corrections (Y-059 to Y-062, H2-006).
5. **Rights in plain words** guide (O-091 to O-099), linked from serious results.
6. **Google Business Profile** (G-051 to G-058).
7. **Glossary of record terms** (H2-019, D-019).
8. **Terms of use** from a solicitor (Y-084).
9. **A focused landing page for ads** (chapter 26).
10. **SPF, DKIM, DMARC** confirmed on the sending domain (N-011, Z-091): check in Resend.

## Next change built: one journey across the site (31 December 2026)
Started on upgrade 1 (the check result page) by auditing the live page against chapter 28. It already has most of
Y-007 to Y-016 (verdict first, sources, share, watch, claim, request a correction). The biggest gap was between pages:
- **Duplicate progress state (chapter 16, Y-015, E-034):** the homepage draft had its own "done" memory, separate
  from the site's existing journey store (`public/hobwell/journey.js`, used by the check, quote and price pages). The
  homepage now reads and writes that same store, so a check done anywhere shows as done everywhere, and step 4 is
  marked when the company has a Hobwell record (as on the check page). Step 1 is now marked by the quote checker when
  a quote is actually checked, not when the form is sent (true, not assumed).
- **The answer's progress line was hard-coded** ("Check 3 of 4 done") and could be wrong. It now counts from the store
  and points to the first unfinished check; when all 4 are done it gives TrustMark's advice (small deposit, card).
- **One word list across pages (P-096, Y-015):** the journey strip on the check, quote and price pages now says
  "Check the quote" (was "Read the quote") and "Check ID and insurance".
Tested: a homepage check marked step 3 in the shared store; a step done elsewhere shows "Done" on the homepage; the
check page's strip shows the homepage's progress. Rules, type and colour at 390 and 1440: as before.
Next for the check result page: rebuild its design on the new system (COMPONENTS.md), section by section.
