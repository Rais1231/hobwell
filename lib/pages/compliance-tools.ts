import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// Two rule calculators for dates the law sets, both worked out in the browser (nothing is sent or stored):
//   /tools/mtd-check            Making Tax Digital for Income Tax: when it starts for you, and your deadlines
//   /tools/landlord-compliance  England landlord safety dates: gas, electrics (EICR), EPC, alarms
// Rules as published on gov.uk, checked December 2026. Not tax or legal advice; each links to the source.

const field = 'w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3.5 py-3 text-[15px] outline-none focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'
const resultBox = 'flex flex-col gap-5 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7'

// "Email me before each date" (lib/reminders.ts). `payload` is a JS expression giving the tool's own inputs; the
// server works out every date again from them.
function reminderForm(tool: 'landlord' | 'mtd', payload: string) {
  return `
          <form id="rm-form" class="flex flex-col gap-2 rounded-xl bg-[#FBF1DE] p-4" novalidate>
            <label for="rm-email" class="text-sm text-[#1E4A3E]">Email me before each date</label>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input id="rm-email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com" class="${field} sm:flex-1">
              <button type="submit" class="${button}">${icon('bell', 16)}Remind me</button>
            </div>
            <p id="rm-status" role="status" class="text-sm text-[#5C6B65]">We’ll send a confirmation first. Each reminder is sent once, with a one-click unsubscribe.</p>
          </form>
          <script>
            (() => {
              const form = document.getElementById('rm-form');
              form.addEventListener('submit', async event => {
                event.preventDefault();
                const status = document.getElementById('rm-status');
                const email = document.getElementById('rm-email').value.trim();
                if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) { status.textContent = 'Enter your email address.'; return; }
                status.textContent = 'Sending…';
                try {
                  const res = await fetch('/api/date-reminders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tool: '${tool}', email, ...(${payload}) }) });
                  const data = await res.json().catch(() => ({}));
                  status.textContent = res.ok ? 'Check your inbox and click the link to turn on ' + data.count + ' reminder' + (data.count === 1 ? '' : 's') + '.'
                    : data.error === 'nothing-upcoming' ? 'There are no upcoming dates to remind you about.'
                    : data.error === 'too-many' ? 'That address already has the most reminders we send. Unsubscribe from some first.'
                    : data.error === 'rate-limited' ? 'Too many requests. Please try again later.' : 'That didn’t work. Please try again.';
                  if (res.ok) window.va?.('event', { name: 'Reminders requested', data: { tool: '${tool}', count: data.count } });
                } catch { status.textContent = 'That didn’t work. Please try again.'; }
              });
            })();
          </script>`
}

// ---------- Making Tax Digital ----------

export function mtdBody() {
  return `
        ${header('Free tool · sole traders and landlords', 'Does Making Tax Digital apply to me?', 'Find out when Making Tax Digital for Income Tax starts for you, and your quarterly deadlines, from your income from self-employment and property. Takes a minute, nothing is stored.')}
        <form id="mtd-form" class="flex flex-col gap-6" novalidate>
          <fieldset class="flex flex-col gap-3">
            <legend class="text-sm text-[#5C6B65]">Your income comes from</legend>
            <div class="flex flex-wrap gap-2">
              <label class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#EADFC6] bg-[#FFFFFF] px-5 text-sm text-[#1E4A3E] has-[:checked]:border-[#1E4A3E] has-[:checked]:bg-[#1E4A3E] has-[:checked]:text-[#FFFFFF]"><input type="checkbox" id="mtd-self" class="sr-only" checked>Self-employment (sole trader)</label>
              <label class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#EADFC6] bg-[#FFFFFF] px-5 text-sm text-[#1E4A3E] has-[:checked]:border-[#1E4A3E] has-[:checked]:bg-[#1E4A3E] has-[:checked]:text-[#FFFFFF]"><input type="checkbox" id="mtd-property" class="sr-only">Renting out property</label>
            </div>
          </fieldset>
          <div class="flex flex-col gap-2">
            <p class="text-sm text-[#5C6B65]">Your total <strong class="font-medium text-[#1E4A3E]">gross</strong> income from self-employment and property together, before expenses, for each tax year. Leave a year blank if you don’t know it yet.</p>
            <div class="grid gap-4 sm:grid-cols-3">
              <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">2024 to 2025 (£)<input id="mtd-y2425" type="number" inputmode="decimal" min="0" step="1" placeholder="e.g. 62,000" class="${field}"></label>
              <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">2025 to 2026 (£)<input id="mtd-y2526" type="number" inputmode="decimal" min="0" step="1" class="${field}"></label>
              <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">2026 to 2027 (£)<input id="mtd-y2627" type="number" inputmode="decimal" min="0" step="1" class="${field}"></label>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('calendar-check', 16)}Check my dates</button>
            <p id="mtd-status" role="status" class="text-sm text-[#5C6B65]"></p>
          </div>
        </form>

        <section id="mtd-result" hidden="" aria-live="polite" aria-labelledby="mtd-title" class="${resultBox}">
          <h2 id="mtd-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]"></h2>
          <p id="mtd-summary" class="max-w-2xl text-[15px] leading-relaxed text-[#1E4A3E]"></p>
          <dl id="mtd-rows" class="flex flex-col divide-y divide-[#EADFC6] border-y border-[#EADFC6]"></dl>
          <div class="flex flex-wrap gap-3">
            <a href="/brief?start=self-assessment" class="${button}">${icon('users', 16)}Get quotes from checked accountants</a>
            <a href="/guides/self-assessment-accountant-cost" class="${quiet}">What accountants charge</a>
          </div>
          <div id="mtd-remind" hidden="">${reminderForm('mtd', '{ startYear: window.__mtdStartYear }')}</div>
        </section>

        <aside class="flex flex-col gap-3 rounded-2xl bg-[#FBF1DE] p-5 text-sm leading-relaxed text-[#5C6B65] sm:p-6">
          <p><span class="text-[#1E4A3E]">How it works.</span> Making Tax Digital for Income Tax applies to sole traders and landlords whose qualifying income (gross income from self-employment and property, before expenses) is over £50,000 from 6 April 2026, over £30,000 from 6 April 2027, and over £20,000 from 6 April 2028, each based on the tax return two years before. You keep digital records, send a quarterly update by 7 August, 7 November, 7 February and 7 May, and a final declaration by 31 January after the tax year ends.</p>
          <p>It doesn’t apply to income from employment, pensions or dividends, or to limited companies and partnerships. Some people are exempt, for example if it isn’t reasonable for them to use digital tools. Not tax advice: check your position on <a href="https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax" rel="noopener" class="${link}">gov.uk</a>.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const money = n => '£' + Math.round(n).toLocaleString('en-GB');
            const COHORTS = [
              { year: 2026, field: 'mtd-y2425', taxYear: '2024 to 2025', threshold: 50000 },
              { year: 2027, field: 'mtd-y2526', taxYear: '2025 to 2026', threshold: 30000 },
              { year: 2028, field: 'mtd-y2627', taxYear: '2026 to 2027', threshold: 20000 },
            ];
            const long = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
            const row = (label, value) => '<div class="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"><dt class="text-[#5C6B65]">' + label + '</dt><dd class="tabular-nums text-[#1E4A3E]">' + value + '</dd></div>';
            $('mtd-form').addEventListener('submit', event => {
              event.preventDefault();
              const status = $('mtd-status');
              if (!$('mtd-self').checked && !$('mtd-property').checked) {
                status.textContent = '';
                $('mtd-title').textContent = 'Making Tax Digital for Income Tax doesn’t apply to you';
                $('mtd-summary').textContent = 'It only covers income from self-employment and property. Income from a job, pensions, savings or dividends, and limited companies, aren’t included.';
                $('mtd-rows').innerHTML = '';
                $('mtd-result').hidden = false;
                return;
              }
              const entered = COHORTS.map(c => ({ ...c, income: $(c.field).value === '' ? null : Number($(c.field).value) }));
              if (entered.every(c => c.income === null)) { status.textContent = 'Enter your gross income for at least one tax year.'; $('mtd-y2425').focus(); return; }
              status.textContent = '';
              const cohort = entered.find(c => c.income !== null && c.income > c.threshold);
              const today = new Date().toISOString().slice(0, 10);
              if (!cohort) {
                const known = entered.filter(c => c.income !== null);
                $('mtd-title').textContent = 'Not yet, on the figures you entered';
                $('mtd-summary').textContent = 'Your income is at or under the threshold for ' + known.map(c => c.taxYear).join(', ') + '. ' + (known.length < 3 ? 'Check again when you know your figures for the later years: the threshold falls to £30,000 for income in 2025 to 2026, and £20,000 for 2026 to 2027.' : 'You can still join voluntarily if you’d like to.');
                $('mtd-rows').innerHTML = COHORTS.map(c => row('From 6 April ' + c.year, 'Over ' + money(c.threshold) + ' in ' + c.taxYear)).join('');
              } else {
                const y = cohort.year;
                const dates = [
                  ['Starts', long(y, 4, 6)],
                  ['1st quarterly update (6 April to 5 July)', long(y, 8, 7)],
                  ['2nd quarterly update (to 5 October)', long(y, 11, 7)],
                  ['3rd quarterly update (to 5 January)', long(y + 1, 2, 7)],
                  ['4th quarterly update (to 5 April)', long(y + 1, 5, 7)],
                  ['Final declaration for ' + y + ' to ' + (y + 1), long(y + 2, 1, 31)],
                ];
                const started = today >= y + '-04-06';
                $('mtd-title').textContent = started ? 'Making Tax Digital already applies to you' : 'Making Tax Digital starts for you on 6 April ' + y;
                $('mtd-summary').textContent = 'Your ' + cohort.taxYear + ' income of ' + money(cohort.income) + ' is over the ' + money(cohort.threshold) + ' threshold. ' + (started ? 'You should be keeping digital records and sending quarterly updates with compatible software.' : 'Before then, choose compatible software and start keeping digital records.') + (y === 2026 ? ' HMRC has said it won’t give penalty points for late quarterly updates in 2026 to 2027.' : '');
                $('mtd-rows').innerHTML = dates.map(([label, value]) => row(label, value)).join('');
              }
              window.__mtdStartYear = cohort ? cohort.year : null;
              $('mtd-remind').hidden = !cohort;
              $('mtd-result').hidden = false;
              $('mtd-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
              window.va?.('event', { name: 'MTD checked', data: { applies: Boolean(cohort), from: cohort ? cohort.year : null } });
            });
          })();
        </script>`
}

// ---------- Landlord compliance (England) ----------

export function landlordBody() {
  return `
        ${header('Free tool · landlords in England', 'Landlord safety dates calculator', 'Enter the dates of your last gas safety check, electrical safety report (EICR) and EPC, and see when each is next due, with the rules that apply. Download the dates to your calendar. Nothing is stored.')}
        <form id="ll-form" class="flex flex-col gap-6" novalidate>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Last gas safety check<input id="ll-gas" type="date" class="${field}"><span class="text-xs">The date on your gas safety record (CP12).</span></label>
            <label class="flex items-center gap-2 self-end pb-3 text-sm text-[#5C6B65]"><input id="ll-nogas" type="checkbox" class="h-4 w-4 accent-[#1E4A3E]">No gas appliances in the property</label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Last electrical safety report (EICR)<input id="ll-eicr" type="date" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Next inspection the EICR recommends (optional)<input id="ll-eicr-next" type="date" class="${field}"><span class="text-xs">Some reports set a shorter interval than 5 years.</span></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">EPC issued on<input id="ll-epc" type="date" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">EPC rating
              <select id="ll-epc-rating" class="${field}"><option value="">Choose</option><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option><option>G</option></select>
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('calendar-check', 16)}Show my dates</button>
            <p id="ll-status" role="status" class="text-sm text-[#5C6B65]"></p>
          </div>
        </form>

        <section id="ll-result" hidden="" aria-live="polite" aria-labelledby="ll-title" class="${resultBox}">
          <h2 id="ll-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]"></h2>
          <ul id="ll-rows" class="flex flex-col divide-y divide-[#EADFC6] border-y border-[#EADFC6]"></ul>
          <div class="flex flex-wrap gap-3">
            <button type="button" id="ll-ics" class="${button}">${icon('calendar-plus', 16)}Add to my calendar</button>
            <a href="/brief?start=gas-safety-check" class="${quiet}">Get quotes: gas safety check</a>
            <a href="/brief?start=eicr" class="${quiet}">Get quotes: EICR</a>
          </div>
          ${reminderForm('landlord', "{ gas: document.getElementById('ll-nogas').checked ? '' : document.getElementById('ll-gas').value, eicr: document.getElementById('ll-eicr').value, eicrNext: document.getElementById('ll-eicr-next').value, epc: document.getElementById('ll-epc').value }")}
        </section>

        <section aria-labelledby="ll-rules-title" class="flex flex-col gap-3 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="ll-rules-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Also required, all year</h2>
          <ul class="flex flex-col gap-2 text-[15px] leading-relaxed text-[#1E4A3E]">
            <li class="flex items-start gap-2.5">${icon('check', 16, 'mt-1 text-[#1E4A3E]')}<span>A <strong class="font-medium">smoke alarm on every storey</strong> used as living accommodation, checked working on the first day of each new tenancy.</span></li>
            <li class="flex items-start gap-2.5">${icon('check', 16, 'mt-1 text-[#1E4A3E]')}<span>A <strong class="font-medium">carbon monoxide alarm</strong> in every room with a fixed combustion appliance, such as a boiler or wood burner (not gas cookers).</span></li>
            <li class="flex items-start gap-2.5">${icon('check', 16, 'mt-1 text-[#1E4A3E]')}<span>Tenants get a copy of the <strong class="font-medium">gas safety record</strong> and the <strong class="font-medium">EICR</strong> within 28 days of each check, and new tenants before they move in.</span></li>
            <li class="flex items-start gap-2.5">${icon('check', 16, 'mt-1 text-[#1E4A3E]')}<span>Any urgent or remedial work an EICR finds must be done within 28 days, or sooner if the report says so.</span></li>
          </ul>
          <p class="text-sm leading-relaxed text-[#5C6B65]">For private rented homes in England. Scotland, Wales and Northern Ireland have different rules. Not legal advice: see <a href="https://www.gov.uk/private-renting/your-landlords-safety-responsibilities" rel="noopener" class="${link}">gov.uk</a> and the guides to <a href="/guides/landlord-gas-safety-certificate-cost" class="${link}">gas safety certificates</a> and <a href="/guides/eicr-cost" class="${link}">EICRs</a>.</p>
        </section>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const today = new Date().toISOString().slice(0, 10);
            const addMonths = (iso, months) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + months); return d.toISOString().slice(0, 10); };
            const long = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
            const daysTo = iso => Math.round((Date.parse(iso + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 86400000);
            const tone = iso => { const d = daysTo(iso); return d < 0 ? ['Overdue', 'bg-[#F5E4DF] text-[#7B2D22]'] : d <= 60 ? ['Due soon', 'bg-[#FAF0DF] text-[#5C4A2E]'] : ['In date', 'bg-[#FBF1DE] text-[#1E4A3E]']; };
            const item = (title, due, note) => { const [label, cls] = tone(due); return '<li class="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"><span><span class="block text-[15px] text-[#1E4A3E]">' + title + ': ' + long(due) + '</span><span class="block text-sm leading-relaxed text-[#5C6B65]">' + note + '</span></span><span class="w-fit shrink-0 rounded-full px-2.5 py-1 text-xs ' + cls + '">' + label + '</span></li>'; };
            let events = [];
            $('ll-nogas').addEventListener('change', () => { $('ll-gas').disabled = $('ll-nogas').checked; });
            $('ll-form').addEventListener('submit', event => {
              event.preventDefault();
              const gas = $('ll-gas').value, eicr = $('ll-eicr').value, eicrNext = $('ll-eicr-next').value, epc = $('ll-epc').value, rating = $('ll-epc-rating').value;
              if (!gas && !eicr && !epc && !$('ll-nogas').checked) { $('ll-status').textContent = 'Enter at least one date.'; return; }
              $('ll-status').textContent = '';
              const rows = [];
              events = [];
              if (gas && !$('ll-nogas').checked) {
                const due = addMonths(gas, 12);
                rows.push(item('Gas safety check due', due, 'Every 12 months, by a Gas Safe registered engineer. Book it up to 2 months early (from ' + long(addMonths(gas, 10)) + ') and you keep the same renewal date.'));
                events.push({ date: due, title: 'Gas safety check due', remind: addMonths(gas, 10) });
              }
              if (eicr) {
                const due = eicrNext && eicrNext < addMonths(eicr, 60) ? eicrNext : addMonths(eicr, 60);
                rows.push(item('Electrical safety report (EICR) due', due, eicrNext && eicrNext < addMonths(eicr, 60) ? 'Your report set a shorter interval than the usual 5 years.' : 'At least every 5 years, by a qualified electrician.'));
                events.push({ date: due, title: 'EICR (electrical safety report) due', remind: addMonths(due, -2) });
              }
              if (epc) {
                const due = addMonths(epc, 120);
                const below = rating && 'FG'.includes(rating);
                rows.push(item('EPC expires', due, (below ? '<strong class="font-medium text-[#7B2D22]">A rating of ' + rating + ' is below the legal minimum of E for letting</strong>, unless a registered exemption applies. ' : rating ? 'Rated ' + rating + ', which meets the current minimum of E. ' : '') + 'An EPC lasts 10 years, and you need a valid one to start a new tenancy.'));
                events.push({ date: due, title: 'EPC expires', remind: addMonths(due, -3) });
              }
              if ($('ll-nogas').checked) rows.push('<li class="py-3 text-[15px] text-[#5C6B65]">No gas appliances: no gas safety check is needed. Carbon monoxide alarms are still needed in any room with a fixed combustion appliance, such as a wood burner.</li>');
              const overdue = events.filter(e => daysTo(e.date) < 0).length;
              $('ll-title').textContent = overdue ? overdue + ' check' + (overdue === 1 ? ' is' : 's are') + ' overdue' : 'Your safety dates';
              $('ll-rows').innerHTML = rows.join('');
              $('ll-ics').hidden = !events.length;
              $('ll-result').hidden = false;
              $('ll-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
              window.va?.('event', { name: 'Landlord dates checked', data: { overdue } });
            });
            // A calendar file with each due date and a reminder before it, made in the browser.
            $('ll-ics').addEventListener('click', () => {
              const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
              const day = iso => iso.replace(/-/g, '');
              const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hobwell//Landlord safety dates//EN', 'CALSCALE:GREGORIAN'];
              events.forEach((e, i) => {
                const reminderDays = Math.max(1, Math.round((Date.parse(e.date) - Date.parse(e.remind)) / 86400000));
                lines.push('BEGIN:VEVENT', 'UID:hobwell-landlord-' + i + '-' + day(e.date) + '@hobwell.co.uk', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day(e.date), 'SUMMARY:' + e.title, 'DESCRIPTION:Book it in good time. Checked professionals at hobwell.co.uk', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e.title + ' soon', 'TRIGGER:-P' + reminderDays + 'D', 'END:VALARM', 'END:VEVENT');
              });
              lines.push('END:VCALENDAR');
              const url = URL.createObjectURL(new Blob([lines.join('\\r\\n')], { type: 'text/calendar' }));
              const a = Object.assign(document.createElement('a'), { href: url, download: 'landlord-safety-dates.ics' });
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
          })();
        </script>`
}
