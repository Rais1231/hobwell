import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/listed-building-check: "Is my home listed or in a conservation area?" by postcode, from the official
// datasets (lib/heritage.ts). Each result says what it means for home improvements, and ends with posting the job.

const field = 'w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3.5 py-3 text-[15px] outline-none focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'

export function listedCheckBody() {
  return `
        ${header('Free tool · England', 'Is my home listed or in a conservation area?', 'Enter your postcode to check the official registers for listed buildings, conservation areas and Article 4 areas, and see what each means for work on your home. Free, no account needed.')}
        <form id="heritage-form" class="grid gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-end" novalidate>
          <label class="flex flex-col gap-1.5 text-sm text-[#3F5C53]">Postcode<input id="heritage-postcode" name="postcode" required maxlength="9" autocomplete="postal-code" placeholder="SL7 1AU" class="${field} uppercase"></label>
          <label class="flex flex-col gap-1.5 text-sm text-[#3F5C53]">House number or name (optional)<input id="heritage-house" name="house" maxlength="60" autocomplete="address-line1" placeholder="13 or Rose Cottage" class="${field}"></label>
          <button type="submit" class="${button} justify-center">${icon('search', 16)}Check</button>
          <p id="heritage-status" role="status" class="text-sm text-[#3F5C53] sm:col-span-3"></p>
        </form>

        <section id="heritage-result" hidden="" aria-live="polite" aria-labelledby="heritage-title" class="flex flex-col gap-5 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7">
          <h2 id="heritage-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]"></h2>
          <div id="heritage-rows" class="flex flex-col divide-y divide-[#EADFC6] border-y border-[#EADFC6]"></div>
          <div id="heritage-listed" class="flex flex-col gap-3"></div>
          <div class="flex flex-col gap-3 rounded-2xl bg-[#FBF1DE] p-5">
            <p class="text-[15px] leading-relaxed text-[#1E4A3E]">Planning work on your home? Post the job free and get quotes from checked local professionals. Mention anything above in your brief so they can quote for it.</p>
            <div class="flex flex-wrap gap-3">
              <button id="heritage-post" type="button" class="${button}">Post this job free${icon('arrow-right', 16)}</button>
              <a href="/tools/building-regs" class="${quiet} bg-[#FFFFFF]">${icon('clipboard-check', 16)}Check Building Regulations too</a>
            </div>
          </div>
        </section>

        <aside class="rounded-2xl bg-[#FBF1DE] p-5 text-sm leading-relaxed text-[#3F5C53] sm:p-6">
          <p><span class="text-[#1E4A3E]">From the official registers, not legal advice.</span> Listed buildings come from Historic England’s National Heritage List; conservation and Article 4 areas from councils’ data on <a href="https://www.planning.data.gov.uk/" rel="noopener" class="${link}">planning.data.gov.uk</a>. Not every council has published its conservation areas yet, so if nothing shows, check your council’s website before you rely on it. A listing can also cover outbuildings and walls in the grounds. If in doubt, ask your council’s planning team before work starts.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
            const LINK = '${link}';
            const ext = (url, label) => url ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" class="' + LINK + '">' + esc(label) + '<span class="sr-only"> (opens in a new tab)</span></a>' : '';
            const row = (iconName, title, body, tone) => '<div class="flex items-start gap-3 py-4"><span class="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' + tone + '"><i data-lucide="' + iconName + '" style="width:16px;height:16px"></i></span><div class="flex flex-col gap-1"><p class="text-[15px] text-[#1E4A3E]">' + title + '</p><p class="text-[15px] leading-relaxed text-[#3F5C53]">' + body + '</p></div></div>';
            const YES = 'bg-[#1E4A3E] text-[#FFFFFF]', NO = 'bg-[#FBF1DE] text-[#1E4A3E]', WARN = 'bg-[#FAF0DF] text-[#5C4A2E]';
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
                $('heritage-rows').innerHTML = rows.join('');

                const mine = d.listed.filter(b => matches(b.name, house));
                const item = b => '<li class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 ' + (mine.includes(b) ? 'font-medium text-[#1E4A3E]' : 'text-[#1E4A3E]') + '"><span>' + esc(b.name) + (b.grade ? ' <span class="text-sm text-[#3F5C53]">· Grade ' + esc(b.grade) + '</span>' : '') + '</span><span class="text-sm text-[#3F5C53]">' + b.metres + 'm' + ext(b.url, 'Official entry') + '</span></li>';
                let listedHtml = '';
                if (mine.length) {
                  listedHtml += row('triangle-alert', 'Your home looks like it’s listed: ' + mine.map(b => esc(b.name) + (b.grade ? ' (Grade ' + esc(b.grade) + ')' : '')).join(', '), 'Check the official entry to be sure it’s your building. If it is, you need listed building consent from the council for most changes inside and out, including windows, doors, walls, roofs and removing original features. Doing listed work without consent is a criminal offence, and the owner can be made to undo it.', WARN);
                } else if (house.trim() && d.listed.length) {
                  listedHtml += '<p class="text-[15px] leading-relaxed text-[#1E4A3E]">We didn’t find “' + esc(house.trim()) + '” among the listed buildings near this postcode, but check the list below: entries are sometimes named differently.</p>';
                }
                listedHtml += d.listed.length
                  ? '<details' + (mine.length || !house.trim() ? ' open' : '') + ' class="rounded-2xl border border-[#EADFC6] p-4"><summary class="cursor-pointer text-[15px] text-[#1E4A3E]">' + d.listed.length + (d.listedCapped ? '+' : '') + ' listed building' + (d.listed.length === 1 ? '' : 's') + ' within about 100m. Is yours one of these?</summary><ul class="mt-2 flex flex-col divide-y divide-[#EADFC6]">' + d.listed.map(item).join('') + '</ul></details>'
                  : row('circle-check', 'No listed buildings within about 100m', 'There are no entries on the National Heritage List close to this postcode, so your home is very unlikely to be listed.', NO);
                $('heritage-listed').innerHTML = listedHtml;
              }
              $('heritage-result').hidden = false;
              if (window.lucide) lucide.createIcons();
              $('heritage-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
              if (window.va) window.va('event', { name: 'heritage_checked', conservation: d.conservationAreas.length > 0, listed: mineCount(d, house) > 0 });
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
