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
