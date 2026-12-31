# Run: launch walkthrough instead of the 5-homeowner test (31 December 2026)

Rais chose to skip real sessions. Test accounts can't stand in for people (NN/g: the value is in watching real
people hesitate), so this is a scripted walkthrough of TESTING.md's tasks on the launch branch (`v0/launch-swap`),
390px, with a video. It finds broken paths, not confusion.

| Task | Result |
| --- | --- |
| "Your builder is Wickes: should you worry?" Type the name, press Check | FAILED at first: `/check?q=Wickes` showed the new search page, empty, with no results. Fixed: any /check search goes to the old page's results list. Then passed: results, then the company record |
| "A quote with a 50% deposit" | Passed: homepage quote box opens the quote checker, deposit and cash flagged "Fix first" |
| "No builder yet" | Passed: Get checked quotes opens /brief; the menu lists all main tasks |

Found while fixing: the new /business page has no paid support forms or ?paid=/?claim= handling, so /business stays
on the old page. The new /check page also lacks the website, VAT and gas lookups (extension links).
Also checked: keyboard only, 400% zoom (no sideways scroll), local speed (LCP is the headline, CLS 0; lab, not 4G).
Not checkable here: screen readers, Windows high-contrast, Safari/Firefox/Edge, real-phone speed.
