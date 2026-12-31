# Run: "before going live" stage (31 December 2026)

stages.md says the last stage adds chapter 9 (Trust) and chapter 10 (Speed) to everything else. Both chapters were
reviewed against the draft, the scriptable checks ran at all 7 sizes, and the problems found were fixed.

## Fixed in this run
| Rule | Problem | Fix |
| --- | --- | --- |
| R-044 (Stanford) | No way to report a wrong result from the answer | "Spotted a mistake? Tell us" in every answer (→ /contact) |
| R-040, R-060 (Baymard, NN/g, UK GDPR) | No reassurance at the quote box, the most sensitive field | "Pasted text is checked in your browser and isn’t sent to us." Verified: the quote checker analyses on the device (public/hobwell/quote-engine.js); only its optional feedback form sends anything, and that sends the rule IDs and a note, not the quote |
| S-013 (web.dev) | On laptops the photo is the largest element (LCP), but wasn't prioritised | `fetchpriority="high"` on the photo |
| S-020 (web.dev) | The bot-protection script blocked rendering in the head | Now `defer`: it's only needed when a check is requested, which is always after the page is ready |
| T-007 (Bringhurst) | The new quote reassurance made one hint 76 characters wide | Hints and small text capped at 30em; longest line now 72 |

## Chapter 9, Trust: passing
Real organisation, company number and address in the footer (R-002, R-036); contact by email and WhatsApp (R-005);
official sources linked, not paraphrased (R-001, R-045); freshness stated, "never more than a day old" (R-008, R-050);
how we're paid and what we don't do (R-012, R-042, R-051); free value before any ask (R-015, R-026, R-027); no fake
urgency, pre-ticked boxes or confirmshaming (R-029 to R-035); cookie choice with equal buttons (R-037); privacy
linked from the footer and the watch form (R-038); Hobwell's own public check (R-057); examples labelled and dated,
the Wickes answer shows "read on <date>" (R-046, R-047); no invented reviews or badges (R-020, R-024, R-025).

## Chapter 9: open (need Rais or real data)
- R-056, R-004, R-028: the founder line is still a draft; a real photo of Rais would help (V-029, F-077).
- R-019 to R-022: independent reviews (for example Google) only once there are real ones; never invented.
- R-016, F-077: the hero photo is generated; a real photo in the same brief is the biggest trust upgrade.
- R-058: every listed channel (email, WhatsApp) needs a reply promise that's kept.

## Chapter 10, Speed: lab results (1440x900, local)
CLS 0, FCP 60 ms, TTFB 3 ms, LCP 60 ms (the photo, now high priority). At 390px the LCP is the headline text and
phones download no photo. Suggestions are debounced (200 ms), stale requests cancelled, and cached at the edge for an
hour (S-039, S-040). Fonts: subset, preloaded, `swap` (S-016 to S-018). Third-party scripts load after the page is
usable; the Meta Pixel only after Accept (S-023, S-024). Prefetch on hover (S-031). The cookie banner is an overlay,
so it can't shift the layout (S-032).

Open: S-006, S-036, S-037 need real phones and field data (Speed Insights after launch, LAUNCH.md budget).

## Scriptable checks at 7 sizes
colour.js 8/8 at every size; rules.js 40/41 (L-018, recorded); type.js 21/21 except T-078 at 360x640 and 844x390
(left-aligned headline, recorded). No contrast fails, lonely last lines, small tap targets or overflow at any size.
