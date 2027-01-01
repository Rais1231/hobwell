import 'server-only'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// /tools/listed-building-check on the new design (runs/2026-12-31-tool-pages.md). Same check as before
// (/api/heritage, lib/heritage.ts; old page lib/pages/listed-check.ts kept for rollback). Each register's
// explanation is unchanged (sourced planning facts); the rows now use the site's three status colours. The link to
// the home grants checker is gone: that tool now redirects to /tools.

export function listedCheckPage() {
  const body = `
    ${toolHero('Free tool · England', 'What planning restrictions apply to my home?', 'Enter your postcode to check 8 official registers at once. They cover listed buildings, conservation and Article 4 areas, green belt, National Landscapes, flood zones, protected trees and scheduled monuments. See what each means for work on your home. Free, no account needed.')}
    <section class="section section--short" aria-label="Check your postcode">
      <div class="container grid">
        <form id="heritage-form" class="span-8 card stack gap-3" novalidate>
          <div class="field">
            <label for="heritage-postcode">Postcode</label>
            <p id="heritage-postcode-hint" class="hint">For example SL7 1AU.</p>
            <input id="heritage-postcode" class="input-short" name="postcode" required maxlength="9" autocomplete="postal-code" autocapitalize="characters" aria-describedby="heritage-postcode-hint">
          </div>
          <div class="field">
            <label for="heritage-house">House number or name (optional)</label>
            <p id="heritage-house-hint" class="hint">So we can tell you if your own home is listed. For example 13 or Rose Cottage.</p>
            <input id="heritage-house" name="house" maxlength="60" autocomplete="address-line1" aria-describedby="heritage-house-hint">
          </div>
          <div><button type="submit" class="btn btn-main">Check my postcode</button></div>
          <p id="heritage-status" class="hint" role="status"></p>
        </form>
      </div>
    </section>

    <section id="heritage-result" class="section section--short tint" aria-live="polite" aria-labelledby="heritage-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="heritage-title" class="h2" tabindex="-1"></h2>
          <div id="heritage-rows" class="heritage-rows"></div>
          <div id="heritage-listed" class="stack gap-2"></div>
          <div class="stack gap-2 tier-block">
            <h3 class="h3">Planning work on your home?</h3>
            <p>Get quotes from checked local professionals. What we found goes into your brief, so they can quote for it.</p>
            <div><button id="heritage-post" type="button" class="btn btn-secondary">Get quotes for the work</button></div>
            <p><a class="link" href="/tools/building-regs">Check if it needs building regulations approval too</a></p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="heritage-about">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="heritage-about" class="h3">Where this comes from</h2>
          <p>Official registers, not legal advice. Listed buildings and scheduled monuments come from Historic England. Flood zones come from the Environment Agency’s Flood Map for Planning.</p>
          <p>National Landscapes and National Parks come from Natural England. Conservation areas, Article 4 areas, green belt and tree preservation orders come from councils. All through <a class="link" href="https://www.planning.data.gov.uk/" target="_blank" rel="noopener noreferrer">planning.data.gov.uk<span class="sr-only"> (opens in a new tab)</span></a>.</p>
          <p>Areas are checked at the centre of your postcode, so a boundary can run through a street. Not every council has published all its data yet: if nothing shows, check your council’s website before you rely on it.</p>
          <p>Flood zones cover rivers and the sea, not surface water. A listing can also cover outbuildings and walls in the grounds. If in doubt, ask your council’s planning team before work starts.</p>
        </div>
      </div>
    </section>`

  return newToolPage(
    {
      slug: 'listed-building-check',
      name: 'Planning restrictions checker',
      title: 'Is my house listed or in a conservation area? | Hobwell',
      description: 'Check your postcode against 8 official registers: listed buildings, conservation and Article 4 areas, green belt, National Landscapes, flood zones and protected trees. Free.',
    },
    body,
    `<script>
          (() => {
            const $ = id => document.getElementById(id);
            const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
            const LINK = 'link';
            const ext = (url, label) => url ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" class="' + LINK + '">' + esc(label) + '<span class="sr-only"> (opens in a new tab)</span></a>' : '';
            // One row per register: a status word in the site's three colours, then what it means (new design, 31 Dec 2026).
            const BADGE = { applies: ['is-ask', 'Applies here'], warn: ['is-ask', 'Check this'], clear: ['is-clear', 'Not found'] };
            const row = (iconName, title, body, tone) => '<div class="heritage-row stack gap-1">' + (BADGE[tone] ? '<p><span class="badge ' + BADGE[tone][0] + '">' + BADGE[tone][1] + '</span></p>' : '') + '<p class="h4">' + title + '</p><p>' + body + '</p></div>';
            const YES = 'applies', NO = 'clear', WARN = 'warn';
            const NATIONS = {
              Wales: ['Cadw', 'https://cadw.gov.wales/advice-support/cof-cymru/search-cadw-records'],
              Scotland: ['Historic Environment Scotland', 'https://portal.historicenvironment.scot/'],
              'Northern Ireland': ['the Department for Communities', 'https://www.communities-ni.gov.uk/topics/historic-environment'],
            };
            let lastResult = null;

            // A listed entry like "13, High Street" or "Rose Cottage" matches the house number or name typed in.
            function matches(name, house) {
              const h = house.trim().toLowerCase();
              if (!h) return false;
              const n = name.toLowerCase();
              if (/^\\d+[a-z]?$/.test(h)) return new RegExp('(^|[\\\\s,-])' + h + '($|[\\\\s,-])').test(n);
              return h.length >= 3 && n.includes(h);
            }

            function render(d, house) {
              lastResult = d;
              $('heritage-title').textContent = d.postcode + (d.district ? ' · ' + d.district : '');
              const rows = [];
              if (!d.england) {
                const [body, url] = NATIONS[d.country] || ['your national heritage body', null];
                rows.push(row('map', 'This postcode is in ' + esc(d.country), 'This checker covers England. In ' + esc(d.country) + ', listed buildings are recorded by ' + esc(body) + '.' + ext(url, 'Search their records') + ' Your council can tell you about conservation areas.', 'info'));
                $('heritage-rows').innerHTML = rows.join('');
                $('heritage-listed').innerHTML = '';
              } else {
                rows.push(d.conservationAreas.length
                  ? row('landmark', 'In a conservation area: ' + d.conservationAreas.map(c => esc(c.name)).join(', '), 'Some changes that normally don’t need planning permission do here, such as cladding, dormer windows, satellite dishes facing the road, and demolishing a building or wall. Trees are protected too: tell the council six weeks before cutting or felling.' + ext(d.conservationAreas[0].url, 'Council details'), YES)
                  : row('landmark', 'No conservation area found for this postcode', 'It isn’t inside one on the official map. Some councils haven’t published theirs yet, so check your council’s website if you’re planning changes to the outside of your home.', NO));
                // Article 4 directions differ: many cover turning homes into shared houses (HMOs), some cover home
                // improvements, others things like industrial land. Only say what we know from the direction's name.
                for (const a of d.article4) {
                  const hmo = /\\bHMO\\b|multiple occupation|\\bC4\\b/i.test(a.name);
                  rows.push(row('file-warning', 'Article 4 direction: ' + esc(a.name), hmo
                    ? 'Turning a family home into a shared house (an HMO) needs planning permission here. Ordinary home improvements aren’t affected by this direction.' + ext(a.url, 'Council details')
                    : 'Your council has removed some permitted development rights in this area. What it covers varies: it can be home improvements such as windows, doors or porches, or something else entirely, such as a change of use. Check what this one covers before you start.' + ext(a.url, 'What it covers'), WARN));
                }

                // Layers that found nothing go on one line at the end, so the page only explains what applies.
                // A layer that couldn't be checked (null) is said so, never shown as "nothing found".
                const clear = [], unknown = [];
                if (d.greenBelt === null) unknown.push('green belt');
                else if (d.greenBelt.length) rows.push(row('trees', 'In the green belt', 'Smaller extensions you can build without planning permission are still allowed here. Anything that needs permission is judged strictly: it mustn’t add a lot to the size of the original house, and new outbuildings or garden rooms can be refused.', YES));
                else clear.push('green belt');

                const LANDSCAPE = { 'national-landscape': 'In a National Landscape (Area of Outstanding Natural Beauty): ', 'national-park': 'In a National Park: ', 'world-heritage': 'In a World Heritage Site: ' };
                if (d.landscapes === null) unknown.push('National Landscapes and National Parks');
                else if (d.landscapes.length) for (const l of d.landscapes) rows.push(row('mountain', LANDSCAPE[l.kind] + esc(l.name), 'Some work that doesn’t normally need planning permission does here: side extensions, rear extensions of more than one storey, roof extensions such as dormers, and cladding the outside of the house.' + ext(l.url, 'Official details'), YES));
                else clear.push('National Landscapes and National Parks');

                const FLOOD_LINK = ext('https://check-long-term-flood-risk.service.gov.uk/postcode', 'Check your exact address');
                if (d.floodZone === null) unknown.push('flood zones');
                else if (d.floodZone === 3) rows.push(row('waves', 'High flood risk area (flood zone 3) on the official flood map', 'Land around here has at least a 1 in 100 chance of flooding from a river each year (or 1 in 200 from the sea), not counting flood defences. A planning application for an extension will usually need a short flood risk assessment. When you have work done, ask about flood-resilient options such as higher sockets, water-resistant plaster and non-return valves.' + FLOOD_LINK, WARN));
                else if (d.floodZone === 2) rows.push(row('waves', 'Medium flood risk area (flood zone 2) on the official flood map', 'Land around here has between a 1 in 1,000 and a 1 in 100 chance of flooding from a river each year (1 in 200 from the sea), not counting flood defences. A planning application for an extension will usually need a short flood risk assessment.' + FLOOD_LINK, WARN));
                else clear.push('river and sea flood zones');

                const TREE_RULE = 'You need the council’s written consent before cutting down, pruning or uprooting a protected tree, including to make room for an extension, driveway or fence. Work without consent can lead to a large fine.';
                if (d.treeAreas === null && d.treesNearby === null) unknown.push('protected trees');
                else if ((d.treeAreas || []).length) {
                  // Councils often leave orders unnamed, so only name the ones that have a real name, once each.
                  const names = [...new Set(d.treeAreas.map(t => t.name).filter(n => !/^tree preservation (order|zone)$/i.test(n)))];
                  rows.push(row('tree-deciduous', 'Trees here are covered by a tree preservation order' + (names.length ? ': ' + names.map(esc).join(', ') : ''), TREE_RULE + ' Ask the council which trees the order covers.' + ext(d.treeAreas[0].url, 'Council details'), YES));
                }
                else if (d.treesNearby > 0) rows.push(row('tree-deciduous', d.treesNearby + ' protected tree' + (d.treesNearby === 1 ? '' : 's') + ' recorded within about 40m', 'One may be in or next to your garden. ' + TREE_RULE, YES));
                else clear.push('tree preservation orders');

                if (d.monuments === null) unknown.push('scheduled monuments');
                else if (d.monuments.length) rows.push(row('castle', 'Scheduled monument nearby: ' + d.monuments.map(m => esc(m.name) + ' (' + m.metres + 'm)').join(', '), 'Any work to a scheduled monument, including digging on its land, needs consent from Historic England. Work on your home itself is usually unaffected, but ask before any ground works close to it.' + ext(d.monuments[0].url, 'Official entry'), YES));
                else clear.push('scheduled monuments');

                if (clear.length) rows.push('<p class="heritage-row">Also checked, nothing found: ' + clear.join(', ') + '.</p>');
                if (unknown.length) rows.push('<p class="notice is-ask">Couldn’t check right now: ' + unknown.join(', ') + '. Try again in a minute.</p>');
                $('heritage-rows').innerHTML = rows.join('');

                const mine = d.listed.filter(b => matches(b.name, house));
                const item = b => '<li' + (mine.includes(b) ? ' class="is-mine"' : '') + '><span>' + esc(b.name) + (b.grade ? ', Grade ' + esc(b.grade) : '') + '</span><span class="row-note">' + b.metres + 'm away.' + ext(b.url, 'Official entry') + '</span></li>';
                let listedHtml = '';
                if (mine.length) {
                  listedHtml += row('triangle-alert', 'Your home looks like it’s listed: ' + mine.map(b => esc(b.name) + (b.grade ? ' (Grade ' + esc(b.grade) + ')' : '')).join(', '), 'Check the official entry to be sure it’s your building. If it is, you need listed building consent from the council for most changes inside and out, including windows, doors, walls, roofs and removing original features. Doing listed work without consent is a criminal offence, and the owner can be made to undo it.', WARN);
                } else if (house.trim() && d.listed.length) {
                  listedHtml += '<p>We didn’t find “' + esc(house.trim()) + '” among the listed buildings near this postcode, but check the list below: entries are sometimes named differently.</p>';
                }
                listedHtml += d.listed.length
                  ? '<details' + (mine.length || !house.trim() ? ' open' : '') + ' class="qa-item"><summary>' + d.listed.length + (d.listedCapped ? '+' : '') + ' listed building' + (d.listed.length === 1 ? '' : 's') + ' within about 100m. Is yours one of these?</summary><ul class="listed-list">' + d.listed.map(item).join('') + '</ul></details>'
                  : row('circle-check', 'No listed buildings within about 100m', 'There are no entries on the National Heritage List close to this postcode, so your home is very unlikely to be listed.', NO);
                $('heritage-listed').innerHTML = listedHtml;
              }
              $('heritage-result').hidden = false;
              $('heritage-title').focus({ preventScroll: true });
              if (window.lucide) lucide.createIcons();
              $('heritage-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
              if (window.va) window.va('event', { name: 'heritage_checked', conservation: d.conservationAreas.length > 0, listed: mineCount(d, house) > 0, flood: d.floodZone || 0, greenBelt: Boolean(d.greenBelt && d.greenBelt.length) });
            }
            const mineCount = (d, house) => (d.england ? d.listed.filter(b => matches(b.name, house)).length : 0);

            $('heritage-form').addEventListener('submit', async event => {
              event.preventDefault();
              const postcode = $('heritage-postcode').value.trim();
              const status = $('heritage-status');
              if (!/^[A-Za-z]{1,2}\\d[A-Za-z\\d]?\\s?\\d[A-Za-z]{2}$/.test(postcode)) { status.textContent = 'Enter a full UK postcode, like SL7 1AU.'; $('heritage-postcode').focus(); return; }
              const submit = event.target.querySelector('button[type=submit]');
              submit.disabled = true;
              status.textContent = 'Checking the official registers…';
              try {
                const res = await fetch('/api/heritage?postcode=' + encodeURIComponent(postcode));
                const d = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(d.error === 'not-found' ? 'We couldn’t find that postcode. Check it and try again.' : d.error === 'rate-limited' ? 'Too many checks right now. Wait a few minutes, then try again.' : d.error === 'bad-postcode' ? 'Enter a full UK postcode, like SL7 1AU.' : 'The official registers aren’t answering right now. Try again in a minute.');
                status.textContent = '';
                render(d, $('heritage-house').value);
              } catch (error) { status.textContent = error.message; } finally { submit.disabled = false; }
            });

            // Hands the job to the brief page with what this check found, like the other tools; nothing is sent yet.
            $('heritage-post').addEventListener('click', () => {
              const d = lastResult;
              const notes = [];
              if (d?.conservationAreas?.length) notes.push('The property is in the ' + d.conservationAreas[0].name + ' conservation area.');
              if (d && mineCount(d, $('heritage-house').value)) notes.push('The building appears to be listed, so the work may need listed building consent.');
              if (d?.greenBelt?.length) notes.push('The property is in the green belt.');
              if (d?.landscapes?.length) notes.push('The property is in ' + d.landscapes[0].name + ', where some permitted development rights are reduced.');
              if (d?.floodZone === 3 || d?.floodZone === 2) notes.push('The official flood map shows flood zone ' + d.floodZone + ' here.');
              if (d?.treeAreas?.length || d?.treesNearby) notes.push('There are protected trees (tree preservation order) at or near the property.');
              try {
                sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: ['Work on my home.', ...notes].join(' '), postcode: d?.postcode || '', trade: 'Not specified', range: null, area: '', createdAt: Date.now() }));
                sessionStorage.removeItem('hobwell-brief-draft-v1');
                sessionStorage.removeItem('hobwell-review-brief-v1');
              } catch {}
              location.href = '/brief';
            });
          })();
</script>`,
  )
}
