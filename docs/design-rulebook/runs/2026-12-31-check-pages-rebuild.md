# Run: Check pages rebuilt from scratch (31 December 2026)

Method: runs/2026-12-31-help-rebuild.md. Removed: the 4-checks block and bank-details lines copied from the homepage,
the links to old guide pages, and the old journey-marking script on the search page.

## Evidence (Google UK suggestions, 31 Dec 2026)
After a check: "accounts overdue companies house meaning", "what happens if accounts overdue", "confirmation
statement overdue meaning", "company in liquidation but still trading", "company in liquidation owes me money",
"disqualified director search". About paying: "is it safe to pay a deposit by bank transfer", "is it ok to give a
contractor a deposit", "what is the safest way to pay a deposit". Before a check: "how to check if a company is
registered", "check a company is legit", "check a company vat number".

## Result page
| Change | Rule | Evidence or source |
| --- | --- | --- |
| Every flagged row now says what it means, under it, in plain words | Y-008, P-017, E-052 | The "…meaning" searches; Companies House and Insolvency Service guidance |
| A director name match links to the official banned-directors search, and says it may be someone else with the same name | Q-072 (fair to the company), R-045 | "disqualified director search" |
| "The safest way to pay a deposit": small and staged, Section 75, the bank's account-name check should match the company | O-006, O-017, A-046 | The three deposit searches; Citizens Advice |
| One next step that fits the result: a clear result goes to the quote check, a flagged one to the questions | E-056, A-010 | Replaces the copied 4-checks block |
| VAT number check with HMRC in "What this check can't tell you" | Y-010, O-026 | "check a company vat number" |
| Heading in their words: "Are its accounts filed on time?" | P-011 | "accounts overdue" searches |
Kept, from the rules (not the old page): verdict first, the record rows, the filing table, watch, send, print, report
a mistake, "this is my company". The questions list is the check engine's output (lib/check/questions.ts).

Tested: a flagged example rendered with the meanings, the banned-list link, the deposit section, the questions next
step and the VAT line (script render); Wickes (all fine) at 390 and 1440.

## Search page
The copied 4-checks block is gone. "Is the company registered and trading?" heads what a check shows (their words);
the VAT check moved into "What a check can't tell you" for every visitor, not only sole traders.

Checks at 390 and 1440: pass except W-022 (company names) on the result page, I-036 and L-018.

## Quote checker
Evidence (Google UK, 31 Dec 2026): "what should a builders quote include", "does a builders quote include vat", "is a
quote legally binding uk", "quote vs estimate legal uk", "how much deposit can a builder ask for", "builder asking for
50 deposit", "builder wants cash", "is it illegal to pay a builder in cash".
- Removed: the copied 4-checks block and its script, "Before you pay anything", and my earlier "What a good quote
  includes" list (its sources weren't checked item by item).
- Added: "Questions people ask about builders’ quotes", five answers in their words, from Citizens Advice consumer
  guidance (quote vs estimate, VAT with the HMRC check, deposits, cash) (Y-067, P-011, R-001).
- The "Try a risky example" quote is new, built from those searches (50% deposit, cash, VAT "if applicable",
  "estimated" total, extras as we go). It still finds 4 to fix and 8 to ask about.
Kept: the checker itself (product engine and rules), privacy line, verdict-first results, the ready-to-send message.
Checks at 390 and 1440: pass except W-002 (one long sentence inside the engine's rule text), W-022 ("WhatsApp").
