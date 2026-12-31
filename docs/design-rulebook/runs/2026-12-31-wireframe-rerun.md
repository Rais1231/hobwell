# Run: wireframe stage, rerun after fixes, 31 December 2026

All 22 problems from the first run fixed. Scripted rules pass at 390, 768, 1440, 1840 except L-018 (line spacing conflict, your call) and L-072 at 1840 (72px header scaled 1.25x by the big-screen rule).

## Fixes
- High (L-074, I-023): No menu on phones and tablets -> A "Menu" button opens all four links (48px rows); Escape closes it and returns focus
- High (A-036, F-097): Suggestions chosen on mouse-down -> Chosen on release, so a slip can be cancelled
- High (W-043): "Check any builder" overclaimed -> "Check a builder against official UK records…"
- Medium (W-049): No meta description -> Added: what it checks, free, anonymous (146 characters)
- Medium (A-070): Two unlabelled search areas -> Labelled "Check a builder" and "Check a builder, end of page"
- Medium (F-017, F-016): Browser pop-up on an empty search -> Our own message by the field; clears as soon as you type
- Medium (F-061): Suggestions didn&apos;t highlight the prediction -> Typed letters plain, the rest of the name bold
- Medium (L-034, L-084): A box inside a box -> The answer step is now plain like steps 1 and 2; only the result is a card
- Medium (W-019, A-064): Links starting with "See" -> "Wickes’s full check", "Hobwell’s own check"
- Medium (W-047, I-011): 9-word headings starting with "Then" -> "Check the price, or ask the right questions" · "No builder? Get up to 3 checked quotes."
- Medium (I-024): "Get quotes" vs "Get checked quotes" -> "Get checked quotes" everywhere
- Medium (L-075): Heading gaps 16, 48, 24, 16, 24px -> 16px under every heading; 48px only before section content
- Low (F-010): Plain text search fields -> type="search" with a Search key on phones
- Low (W-060): Builder, tradespeople, trades mixed -> "Builder" throughout; "For trades" stays as the menu label for that audience
- Low (L-005): 24px phone margins -> 16px (Material compact)
- Low (L-072): 73px header on phones -> 64px on phones, 72px from tablets up
- Low (L-080): 12px button inside a 16px box -> 8px, so the corners nest
- Low (L-062): 7/5 splits -> Two-thirds and one-third (8/4) throughout
- Low (L-028, L-097): Search below the fold on a sideways phone -> Hero tightens on short screens: search box now on the first screen (bottom 6px just below)
- Low (I-084): Status badge looked like a button -> Plain bold text with a dot
- Low (W-048): 70-character title -> 50 characters
- Low (A-061, L-018): Body line spacing 1.45 -> 1.5 (27px). Rules conflict here: WCAG 1.4.8 and Matej Latin win over Butterick's 145% and the 4px rhythm, so L-018 is recorded as your call

## Upgrades (biggest positive recommendations, ranked)
- 1. Test with five homeowners: A 5-second test ("what does this site do?") and one task ("check this builder"). Five people find most usability problems; everything so far is expert judgment, not evidence. [NN, GOV, KRUG] Effort: You: an hour with 5 people. I write the script and questions. When: Now, before step 3
- 2. Show the answer on the homepage: When someone picks a suggestion, show the live headline result right there (status plus three rows), with "See the full check" to continue. The result is the peak moment: make it instant. [NN real content, LAWS Doherty and peak-end, FOGG ability, KRUG] Effort: Medium build: uses the existing check data. When: Now (structure), styled in step 5
- 3. Frame the page as the four checks before you pay: The check page already shows "Before you pay · four checks" with "1 of 4 done". Using the same four steps on the homepage makes one connected journey and uses the pull of a goal that's nearly done. [LAWS chunking and goal-gradient, NN consistency] Effort: Small: wording and structure. When: Now
- 4. Get real independent reviews: A Google Business Profile, then ask the first people who use Hobwell. Every participant in Nielsen Norman's study read external reviews; the first five reviews make the biggest difference. [NN trust, SPIEGEL, STAN] Effort: You: set up the profile; I add it once there are 5 or more. When: Before going live
- 5. Use the words people search with: Your Search Console data shows the exact words people use to find Hobwell. Headings and labels that match get more clicks and are easier to recognise. [GOV, NN information scent] Effort: Small: I can pull it now. When: Now
- 6. Say the records are read live: Each check reads Companies House at that moment. Saying "read live when you check" shows the data is current, one of Stanford's credibility signals. [STAN] Effort: Tiny: one line. When: Now
- 7. A one-line founder reason: Without a photo: "I started Hobwell because finding a builder you can trust was too hard" (in your words). Real people with a real reason build trust. [STAN, CIALDINI liking] Effort: Tiny: your sentence. When: Now
- 8. Make the next page feel instant: Start loading the check page as soon as someone focuses the search box, so the result appears with no wait. [VITALS, LAWS Doherty] Effort: Small. When: Step before going live
- 9. Fill the hero with the real result: On big screens the hero's right side is empty. The live sample result is the strongest thing to put there: real content, and the one element people will remember. [NN, LAWS Von Restorff, RAMS] Effort: Part of step 5. When: Step 5
- Not yet. Show how many people use the check: Real numbers since tracking began on 20 December: 26 checks by 13 people. Small numbers backfire as social proof, so this waits until the number is persuasive. [CIALDINI] Effort: Revisit monthly. When: Later
