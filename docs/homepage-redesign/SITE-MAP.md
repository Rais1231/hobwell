# How many pages Hobwell should have (31 December 2026)

Question from Rais: make sure the site doesn't have too many pages, going by our sources.

## What the sources say
- Google, "Creating helpful content" (people-first questions): "Does your site have a primary purpose or focus?"
  Warning sign: "Are you producing lots of content on many different topics in hopes that some of it might perform
  well in search results?" Also: removing old pages only to look "fresh" doesn't help, so every removal below is for
  the visitor (one clear page per job), not for rankings.
- Google spam policies, doorway abuse: "Creating substantially similar pages that are closer to search results than a
  clearly defined, browseable hierarchy." Scaled content abuse: "many pages ... generated for the primary purpose of
  manipulating search rankings."
- Google spam policies, legitimate redirects: "Consolidating several pages into one."
- Rulebook: G-037 one URL per page, G-034 hub pages, G-031 important pages within 3 clicks, G-054/G-060 local pages
  only with genuinely local content, X-024/G-038 no orphan pages, G-063 publish original data,
  29-our-business.md (the primary purpose: check a builder before you pay).

## What the data says (Search Console, Sept 2025 to Dec 2026)
- 350 URLs had impressions; 26 clicks in total, 19 of them to the homepage.
- Every guide, cost, tool and trade page sits at an average position of 45 to 96 (page 5 to 10). None brings visits.
- So cutting pages costs almost nothing in search today, and a focused site is what the sources reward.

## Today: 158 pages in the sitemap (plus company check pages)
56 cost pages, 26 guides, 12 tools, 25 trade-in-town pages, 5 trade hubs, 3 "alternative" pages, and about 30 others.

## The new site: about 60 pages (plus company check pages)
| Group | Pages | Why |
| --- | --- | --- |
| Home, check search, check result | 3 page types | The primary purpose |
| Company pages and the A to Z list | demand-driven | Real register data, only indexed when people check them (already built) |
| Quote checker | 1 | One page for "is this quote fair" |
| Guides hub and guides | 5 | Each answers a searched question (runs/) |
| Research hub and 3 studies | 4 | Original data (G-063) |
| Tools hub and homeowner tools | 7 | Complaint letter, contract, building regs, listed building, company watch, doorstep report |
| For trades, jobs waiting | 2 | The trade side on one page, plus the live job list |
| Trade hubs and trade-in-town | 30 | Real register counts per town (G-054); only where a town has companies |
| About, help, contact | 3 | About absorbs "how we check", "our rules" and "in the open" |
| Sign in, account, passwords | 5 | Not indexed |
| Privacy, accessibility, terms, error pages | 5 | Required |

## Merged into one page (301 redirects at the swap)
| From | To | Rule |
| --- | --- | --- |
| /quote-check, /quote-compare | /tools/quote-analyser (compare: #compare) | One page per job (G-037); compare brought back inside it 1 Jan 2027 |
| /join, /no-lead-fees, /checkatrade-alternative, /bark-alternative, /mybuilder-alternative | /business | 3 near-identical "alternative" pages are the doorway pattern |
| /how-we-check, /rules, /open | /about | One page about how Hobwell works |
| 26 old guides | the matching new guide, or /guides | Old wording never carried over |
| /new | / | A changelog isn't a page people need |

## Rais to decide (outside the primary purpose)
Recommendation from the sources: take these off the site (redirect), or keep them as not-indexed tools for existing
users, because they're "many different topics" away from checking a builder.
1. /accountants, /web-developers: not home repairs.
2. Trade-side tools: /tools/late-payment-interest, /tools/cis-vat-calculator, /tools/mtd-check (could live inside
   the For trades page instead).
3. /tools/landlord-compliance, /tools/home-grants, /survey-check.
4. /subcontractors, /partners (agents), the 2 Chrome extension pages, /developers (keep, not indexed: it serves
   AI assistants).
5. /cost and its 56 job pages: one template, ranges that aren't from a linked source. Recommendation: not indexed
   until real prices from quotes exist, then one page per job with enough real prices.

Already right: /high-wycombe/electricians and the other town/trade pairs already redirect to one address.

## Not pages (private links and files), unchanged
/a, /i, /n, /p, /q, /r, /receipt, /pay, /sign, /slot, /lock, /pass, /verify, /pc, /d, /leaflet, /neighbour-notes,
/no-post, /deposit-check, /home-pack, /embed, /mcp, /.well-known, /llms.txt, /openapi.json. All already not indexed
or not HTML.

## Done (31 December 2026, Rais: "do what the recommendations are")
Live as soon as the branch is merged (next.config.mjs focusRedirects, app/sitemap.ts):
- 301s: /quote-check, /quote-compare to the quote checker; /join, /no-lead-fees, /subcontractors and the 3
  "alternative" pages to /business; the trade tools (late payment interest, CIS VAT, MTD) to /business; landlord,
  home grants and /survey-check to /tools; /how-we-check to /about; /accountants, /web-developers and /new to /.
- Cost pages: still there for people, hidden from search (X-Robots-Tag noindex, follow) and out of the sitemap.
- Sitemap: 158 to 83 addresses. At the swap, the 26 old guides become the 4 new ones: about 61.
- Main menu: "Prices" (the cost pages) replaced by "Check a quote"; "Job prices" taken out of the footer.
Kept after checking: /rules (the marketplace rules and disputes, Y-085, linked from 34 files) and /open (open data,
G-063), both linked from the new About page. /partners, the 2 Chrome extension pages and /developers stay.
At the swap: next.config.mjs swapRedirects sends the 26 old guides to the closest new page.
Gap found: nothing new answers "how do I check a builder's bank details". Payment fraud is core to "before you pay",
so it's the next guide to build (evidence first, as in runs/2026-12-31-help-rebuild.md).
Also next: the /tools hub (old design) still lists the tools that now redirect; it gets rebuilt with the 6 kept.
