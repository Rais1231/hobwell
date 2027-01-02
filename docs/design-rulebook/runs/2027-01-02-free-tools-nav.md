# Run: free tools easy to reach (2 January 2027)

Rais: many people may come only for the free tools; they should be easy to reach.
Found: header and phone menu had Check a quote, Get checked quotes, For trades, Sign in. The other 5 tools
(building regulations, planning restrictions, simple agreement, watch a company, complaint letter) and /tools were
reachable only from the footer ("All tools") or search. Homepage linked only the quote checker.
Rules: HF-028 Don't hide important tasks only in the footer; HF-016 about 5 to 7 top-level items; HF-017 most common
first; HF-041 menu labels match desktop.
Built: "Free tools" (/tools) after Get checked quotes in both headers (lib/pages/shell.ts SITE_HEADER and
public/hobwell/index.html); the same nav is the phone menu. Current-page marking is exact-path (site-core.js), so
/tools marks Free tools and no tool page marks two links.
Checked: one row, no overlap, header 64px at 1024/1280/1440/1840 (home + other pages); phone menu shows it.

Part 2 (Rais: the A to Z and other important things are hard to find). Crawled from the homepage (23 main pages):
/check/companies (A to Z, 3,001 companies) was linked from 1 page, in neither header nor footer; the footer's
"Local companies" went to /high-wycombe (I-020, HF-018). /cost (typical prices, 56 jobs) reachable only from tool
pages (HF-028). Research and About are footer-only, which is right for company information (HF-048).
Built: "Or browse local companies A to Z, by town and trade" under the search on /check (G-034, G-031); footer Free
tools: Building rules, Typical prices, Local companies A to Z, All tools (both footers); Free tools page lists the
A to Z (Before you hire) and Typical prices (Before you pay); the 4 curated towns' "first 12" end with "See all
[town] companies, A to Z" (#town-<slug>). The 5 non-curated towns get no link: the A to Z doesn't list them (P-046).
After: A to Z linked from 11 of 23 main pages' content plus every footer.
