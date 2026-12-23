import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/listed-building-check: "Is my home listed or in a conservation area?" by postcode, from the official
// datasets (lib/heritage.ts). Each result says what it means for home improvements, and ends with posting the job.

const field = 'w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-3 text-[15px] outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'

export function listedCheckBody() {
  return `
        ${header('Free tool · England', 'What planning restrictions apply to my home?', 'Enter your postcode to check eight official registers in one go: listed buildings, conservation and Article 4 areas, green belt, National Landscapes, flood zones, protected trees and scheduled monuments. See what each means for work on your home. Free, no account needed.')}
        <form id="heritage-form" class="grid gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-end" novalidate>
          <label class="flex flex-col gap-1.5 text-sm text-[#4E5B4C]">Postcode<input id="heritage-postcode" name="postcode" required maxlength="9" autocomplete="postal-code" placeholder="SL7 1AU" class="${field} uppercase"></label>
          <label class="flex flex-col gap-1.5 text-sm text-[#4E5B4C]">House number or name (optional)<input id="heritage-house" name="house" maxlength="60" autocomplete="address-line1" placeholder="13 or Rose Cottage" class="${field}"></label>
          <button type="submit" class="${button} justify-center">${icon('search', 16)}Check</button>
          <p id="heritage-status" role="status" class="text-sm text-[#4E5B4C] sm:col-span-3"></p>
        </form>

        <section id="heritage-result" hidden="" aria-live="polite" aria-labelledby="heritage-title" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
          <h2 id="heritage-title" class="text-xl font-normal tracking-tight"></h2>
          <div id="heritage-rows" class="flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]"></div>
          <div id="heritage-listed" class="flex flex-col gap-3"></div>
          <div class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5">
            <p class="text-[15px] leading-relaxed text-[#263E34]">Planning work on your home? Post the job free and get quotes from checked local professionals. Mention anything above in your brief so they can quote for it.</p>
            <div class="flex flex-wrap gap-3">
              <button id="heritage-post" type="button" class="${button}">Post this job free${icon('arrow-right', 16)}</button>
              <a href="/tools/building-regs" class="${quiet} bg-[#FFFFFF]">${icon('clipboard-check', 16)}Check Building Regulations too</a>
              <a href="/tools/home-grants" class="${quiet} bg-[#FFFFFF]">${icon('percent', 16)}See which grants you can get</a>
            </div>
          </div>
        </section>

        <aside class="rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#4E5B4C] sm:p-6">
          <p><span class="text-[#263E34]">From the official registers, not legal advice.</span> Listed buildings and scheduled monuments come from Historic England; flood zones from the Environment Agency’s Flood Map for Planning; National Landscapes and National Parks from Natural England; conservation areas, Article 4 areas, green belt and tree preservation orders from councils. All via <a href="https://www.planning.data.gov.uk/" rel="noopener" class="${link}">planning.data.gov.uk</a>. Areas are checked at the centre of your postcode, so a boundary can run through a street. Not every council has published all its data yet, so if nothing shows, check your council’s website before you rely on it. Flood zones cover rivers and the sea, not surface water. A listing can also cover outbuildings and walls in the grounds. If in doubt, ask your council’s planning team before work starts.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
            const LINK = '${link}';
            const ext = (url, label) => url ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" class="' + LINK + '">' + esc(label) + '<span class="sr-only"> (opens in a new tab)</span></a>' : '';
            const row = (iconName, title, body, tone) => '<div class="flex items-start gap-3 py-4"><span class="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' + tone + '"><i data-lucide="' + iconName + '" style="width:16px;height:16px"></i></span><div class="flex flex-col gap-1"><p class="text-[15px] text-[#263E34]">' + title + '</p><p class="text-[15px] leading-relaxed text-[#4E5B4C]">' + body + '</p></div></div>';
            const YES = 'bg-[#244B3D] text-[#FFFFFF]', NO = 'bg-[#F0F3E9] text-[#244B3D]', WARN = 'bg-[#FAF0DF] text-[#5C4A2E]';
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
                rows.push(row('map', 'This postcode is in ' + esc(d.country), 'This checker covers England. In ' + esc(d.country) + ', listed buildings are recorded by ' + esc(body) + '.' + ext(url, 'Search their records') + ' Your council can tell you about conservation areas.', NO));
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

                if (clear.length) rows.push('<p class="py-4 text-[15px] leading-relaxed text-[#4E5B4C]">Also checked, nothing found: ' + clear.join(', ') + '.</p>');
                if (unknown.length) rows.push('<p class="py-4 text-[15px] leading-relaxed text-[#5C4A2E]">Couldn’t check just now: ' + unknown.join(', ') + '. Please try again in a minute.</p>');
                $('heritage-rows').innerHTML = rows.join('');

                const mine = d.listed.filter(b => matches(b.name, house));
                const item = b => '<li class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 ' + (mine.includes(b) ? 'font-medium text-[#263E34]' : 'text-[#263E34]') + '"><span>' + esc(b.name) + (b.grade ? ' <span class="text-sm text-[#4E5B4C]">· Grade ' + esc(b.grade) + '</span>' : '') + '</span><span class="text-sm text-[#4E5B4C]">' + b.metres + 'm' + ext(b.url, 'Official entry') + '</span></li>';
                let listedHtml = '';
                if (mine.length) {
                  listedHtml += row('triangle-alert', 'Your home looks like it’s listed: ' + mine.map(b => esc(b.name) + (b.grade ? ' (Grade ' + esc(b.grade) + ')' : '')).join(', '), 'Check the official entry to be sure it’s your building. If it is, you need listed building consent from the council for most changes inside and out, including windows, doors, walls, roofs and removing original features. Doing listed work without consent is a criminal offence, and the owner can be made to undo it.', WARN);
                } else if (house.trim() && d.listed.length) {
                  listedHtml += '<p class="text-[15px] leading-relaxed text-[#263E34]">We didn’t find “' + esc(house.trim()) + '” among the listed buildings near this postcode, but check the list below: entries are sometimes named differently.</p>';
                }
                listedHtml += d.listed.length
                  ? '<details' + (mine.length || !house.trim() ? ' open' : '') + ' class="rounded-2xl border border-[#DDE2D5] p-4"><summary class="cursor-pointer text-[15px] text-[#244B3D]">' + d.listed.length + (d.listedCapped ? '+' : '') + ' listed building' + (d.listed.length === 1 ? '' : 's') + ' within about 100m. Is yours one of these?</summary><ul class="mt-2 flex flex-col divide-y divide-[#DDE2D5]">' + d.listed.map(item).join('') + '</ul></details>'
                  : row('circle-check', 'No listed buildings within about 100m', 'There are no entries on the National Heritage List close to this postcode, so your home is very unlikely to be listed.', NO);
                $('heritage-listed').innerHTML = listedHtml;
              }
              $('heritage-result').hidden = false;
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
                if (!res.ok) throw new Error(d.error === 'not-found' ? 'We couldn’t find that postcode. Check it and try again.' : d.error === 'rate-limited' ? 'Too many checks just now. Please wait a few minutes.' : d.error === 'bad-postcode' ? 'Enter a full UK postcode, like SL7 1AU.' : 'The official registers aren’t answering just now. Please try again in a minute.');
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
        </script>`
}
