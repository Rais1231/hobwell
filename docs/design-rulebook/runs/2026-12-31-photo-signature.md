# Run: step 5, photo and signature element (31 December 2026)

Built from chapter 4's positive recommendations (plus C-055, L-062, L-065, W-063, S-009 to S-015), not from the old site.

## Photo (hero, right third on screens 1024px and wider)
- Shows the service happening (V-030): a homeowner at her kitchen table, a builder's quote beside her, checking on her
  phone. An ordinary person and home, unposed, not an advert (V-029, V-031); no readable text in it (W-094).
- Her gaze and body point left, toward the headline and search (V-032, L-065).
- Graded cool and slightly darker to sit with the palette and not outshine the search (C-055, V-008): brightness -5%,
  saturation -18%, a touch of blue in the shadows.
- Two-thirds / one-third split with the text (L-062); 4:5 crop keeps her face and the quote (V-069).
- Speed: WebP, 448 and 895px wide, srcset + sizes, width and height set (S-009, S-010, S-014, L-051); 19 KB at
  normal density, 55 KB on sharp screens. Phones and tablets download nothing (a 1px placeholder) so the search stays
  first and fast (S-011).
- Decorative, so alt="" (A-078, W-063).
- Different from the old site: the old check tab used a doorstep photo with a builder in it and a card over its foot.
  This is a new scene, with no card.

### Not applied, and why
- V-028 / V-029 ask for REAL photos of real people. This is a generated image, so it is an interim. The sources' top
  recommendation: replace it with a real photo, for example a real High Wycombe homeowner (with permission) in the same
  pose and light. Upgrade 1 below.

## Signature element: the route through the 4 checks (V-050)
- The 4 checks are drawn as one connected route: each number sits on a continuous line (V-013 uniform connectedness,
  V-016 continuation).
- After a live check (or "Try it on Wickes"), step 3 turns green and says "Done: <company>" (goal gradient, Laws of UX;
  green = fine, C-045; colour plus a word, C-014). It matches "Check 3 of 4 done" in the answer card (P-080).
- Purposeful, not decoration (V-024, V-070): it shows where you are and what is left. No motion added.

## Results (7 sizes)
colour.js all pass; rules.js all pass except L-018 (recorded); type.js all pass except T-078 at 360x640 and 844x390
(4-line headline; T-078 is for centred headlines, ours is left-aligned: Your call). No contrast fails, no lonely last
lines, no small tap targets, no overflow. Photo loads only at 1024px and wider.

## Upgrades (ranked)
1. A real photo instead of the generated one (V-028, V-029): biggest trust gain. Same brief as above.
2. Remember progress across pages (mark check 1 done after the quote checker, check 2 after the price page). Step 6.
3. Founder photo next to his quote once he's happy with the wording (P-067, V-029).
