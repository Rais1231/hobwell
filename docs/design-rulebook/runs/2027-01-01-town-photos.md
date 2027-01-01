# Run: real, free-to-use photos on the 9 town pages (1 January 2027)

Rais: "do what those sources recommend for using real photos that are free to use, like Geograph Britain".
Branch v0/town-photos, from main (986b7e8). Chapter 13 (photos) applied; the brief came first (F-096).

## Why these photos, and why not others
- Google Maps / Street View / Places photos: not allowed off Google's own maps (Google terms; contributors own the
  copyright). Not used.
- Unsplash / Pexels: free for business use, but their search blocks automated tools; Rais can send links for the
  homepage hero later.
- Geograph Britain and Ireland (via Wikimedia Commons): real photos of every UK street, free for business use with a
  credit (CC BY-SA, one CC BY). Used for the town pages, where a real photo of the actual town is informative local
  detail (F-001, F-031), not decoration.

## Brief (from chapter 13)
One photo per town of its recognisable centre, eye level, daylight, no close-up identifiable faces (F-076),
nothing competing for the eye (F-033), 3:2 landscape. Beside the intro on desktop, after the quote form on phones,
so it never pushes the main action down (F-063). Caption says what it shows and credits title, author, source and
licence (F-066, F-067; CC attribution). WebP, 560 and 1120 wide, width and height set, compressed (F-089 to F-094).
Several candidates per town, chosen by looking at them (F-097, F-098).

## Chosen (19 candidates looked at; reasons)
| Town | Photo | Photographer, year | Licence | Why |
|---|---|---|---|---|
| High Wycombe | High Street with the Guildhall (geograph 4879468) | Peter Trimming, 2016 | CC BY-SA 2.0 | Instantly recognisable; people small and distant |
| Marlow | Marlow Bridge (geograph 7954148) | N Chadwick, 2023 | CC BY-SA 2.0 | Marlow's landmark; the high street shots were grey |
| Beaconsfield | London End (geograph 7292899) | David Howard, 2022 | CC BY-SA 2.0 | Old town in daylight |
| Amersham | High Street with the Market Hall (geograph 6618089) | Steve Daniels, 2020 | CC BY-SA 2.0 | Half-timbered old town, clearly Amersham |
| Maidenhead | The Waterside Quarter (geograph 8122285) | Chris j wood, 2025 | CC BY-SA 4.0 | The only recent, clear centre shot |
| Reading | Broad Street (geograph 8045275) | Chris j wood, 2025 | CC BY 4.0 | Main shopping street, daylight |
| Slough | High Street (geograph 2735866) | Stephen McKay, 2011 | CC BY-SA 2.0 | Best available; year shown in the credit |
| Oxford | 49 to 52 High Street (geograph 5722061) | John M, 2018 | CC BY-SA 2.0 | Recognisably Oxford |
| Aylesbury | High Street (geograph 8358672) | Bikeboy, 2026 | CC BY-SA 2.0 | Recent; cropped to the right so a fast-food sign doesn't dominate |

## Built
- lib/town-photos.ts: each photo's place, alt text, photographer, year, licence, licence link and source page.
- lib/pages/local-pages.ts townPhoto(): a figure at the top of the town page's side panel, with srcset/sizes,
  width and height, and the credit: "<place>. Photo: <author> (link to source), <year>, <licence> (link), cropped."
  Cropping is an adaptation, so the CC BY-SA versions stay under the same licence, as the licence requires.
- public/hobwell/img/towns/<slug>-560.webp and -1120.webp (about 30 KB and 45 to 160 KB; a page loads one).
- site.css .town-photo: 3:2, 16px corners like the site's cards (F-069).

## Checks
Types pass. All 9 town pages show their own photo and credit. Runner scripts at 7 sizes on /high-wycombe, /slough
and /aylesbury: no fails from the change (Aylesbury's only flag is a registered company name, "3j's Infosystems
Limited", there before). The right file loads for the screen size. No console errors.

## Still best
Rais's own photos (a real homeowner, a real trade, the founder) rank above all of these (F-004, F-077).

## Added later the same day (Rais: "add town photos in places where it would feel good, don't add too many")
Where else a photo passes chapter 13: only pages about that exact town. Added to the trade-in-town pages for the
same 9 towns (45 pages, e.g. /plumbers/high-wycombe), at the top of the side panel, one photo per page (F-071).
Not added: trade hubs, counties and other places (a High Wycombe photo labelled for Flackwell Heath or Birmingham
would be untrue or irrelevant: F-068, F-072), research, tools, guides and company pages (decoration: F-002,
F-062). Runner scripts at 7 sizes on /plumbers/high-wycombe and /electricians/oxford: no fails.
