import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/home-grants: which home improvement grants someone may get, from six plain questions. Rules are written
// out from the official GOV.UK pages and checked on CHECKED_ON; every result links to the official page, and
// nothing typed here is sent anywhere. Schemes change, so re-check the dates below whenever this is edited.
//   - Boiler Upgrade Scheme (England and Wales): £7,500 air or ground source heat pump, £5,000 biomass boiler,
//     £2,500 air-to-air; an extra £1,500 until 31 March 2027 for homes on oil or LPG with no mains gas
//   - Warm Homes: Local Grant (England): free upgrades from the council for low-income, privately owned homes
//     rated EPC D to G
//   - Disabled Facilities Grant: up to £30,000 England, £36,000 Wales, £25,000 Northern Ireland; not Scotland
//   - 0% VAT on energy-saving materials installed in homes, until 31 March 2027
// ECO4 closes on 31 December 2026 and the Great British Insulation Scheme ended in March 2026, so neither is offered.

export const GRANTS_CHECKED_ON = '23 December 2026'

const choice = (name: string, value: string, label: string) =>
  `<label class="flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-5 text-center text-sm text-[#263E34] transition hover:border-[#929E73] has-[:checked]:border-[#244B3D] has-[:checked]:bg-[#244B3D] has-[:checked]:text-[#FFFFFF] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#DDE2D5]"><input type="radio" name="${name}" value="${value}" class="sr-only">${label}</label>`

const question = (n: number, name: string, legend: string, options: [string, string][], hint = '') => `
          <fieldset class="flex flex-col gap-3">
            <legend class="max-w-2xl text-lg font-normal leading-snug tracking-tight">${n}. ${legend}</legend>
            ${hint ? `<p class="-mt-1 max-w-2xl text-sm leading-relaxed text-[#4E5B4C]">${hint}</p>` : ''}
            <div class="flex flex-wrap gap-2">${options.map(([value, label]) => choice(name, value, label)).join('')}</div>
          </fieldset>`

export function grantsCheckBody() {
  return `
        ${header('Free tool · UK', 'Which home improvement grants can I get?', 'Answer six quick questions to see which government grants and savings you may qualify for, how much they’re worth and how to apply: heat pumps, insulation, solar and adaptations for disability. Free, no account needed, and your answers never leave this page.')}
        <form id="grants-form" class="flex flex-col gap-7" novalidate>
          ${question(1, 'nation', 'Where is the home?', [['england', 'England'], ['wales', 'Wales'], ['scotland', 'Scotland'], ['ni', 'Northern Ireland']])}
          ${question(2, 'tenure', 'Do you own it or rent it?', [['own', 'I own it (or I’m the landlord)'], ['private', 'I rent from a private landlord'], ['social', 'I rent from a council or housing association']])}
          ${question(3, 'heating', 'How is it heated now?', [['gas', 'Mains gas boiler'], ['oil', 'Oil or LPG'], ['electric', 'Electric heaters or storage heaters'], ['low', 'Heat pump or biomass already'], ['unsure', 'Not sure']])}
          ${question(4, 'income', 'Is your household income £36,000 a year or less, or does anyone get means-tested benefits?', [['low', 'Yes'], ['high', 'No'], ['unsure', 'Not sure']], 'Means-tested benefits include Universal Credit, Pension Credit, Income Support and income-based Jobseeker’s Allowance.')}
          ${question(5, 'epc', 'What is the home’s energy rating (EPC)?', [['dg', 'D, E, F or G'], ['ac', 'A, B or C'], ['unknown', 'I don’t know']], `You can <a href="https://www.gov.uk/find-energy-certificate" target="_blank" rel="noopener noreferrer" class="${link}">look it up free on GOV.UK<span class="sr-only"> (opens in a new tab)</span></a> with your postcode.`)}
          ${question(6, 'disability', 'Does anyone living there need changes to the home because of a disability or age-related needs?', [['yes', 'Yes'], ['no', 'No']], 'For example a stairlift, ramp, level-access shower or downstairs bedroom.')}
          <p id="grants-status" role="status" class="text-sm text-[#4E5B4C]">Answer all six to see your results.</p>
        </form>

        <section id="grants-result" hidden="" aria-live="polite" aria-labelledby="grants-title" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
          <h2 id="grants-title" class="text-xl font-normal tracking-tight"></h2>
          <div id="grants-rows" class="flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]"></div>
          <details id="grants-other-wrap" class="rounded-2xl border border-[#DDE2D5] p-4">
            <summary class="cursor-pointer text-[15px] text-[#244B3D]">Schemes that don’t fit your answers, and why</summary>
            <div id="grants-other" class="mt-2 flex flex-col divide-y divide-[#DDE2D5]"></div>
          </details>
          <p class="flex items-start gap-2.5 rounded-xl bg-[#FAF0DF] p-4 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('shield-alert', 18, 'mt-0.5')}<span>Real grant schemes never charge you to apply. Be wary of cold calls, texts or door knocks offering “free government grants”: apply through the official links above, and <a href="/doorstep" class="${link}">check a doorstep caller</a> before letting anyone in.</span></p>
          <div class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5">
            <p class="text-[15px] leading-relaxed text-[#263E34]">Ready to get quotes? Post the job free and checked local professionals will quote. For the Boiler Upgrade Scheme, choose an MCS-certified installer: they apply for the grant and take it off your bill.</p>
            <div class="flex flex-wrap gap-3">
              <button id="grants-post" type="button" class="${button}">Post this job free${icon('arrow-right', 16)}</button>
              <a href="/tools/listed-building-check" class="${quiet} bg-[#FFFFFF]">${icon('landmark', 16)}Check planning restrictions too</a>
            </div>
          </div>
        </section>

        <aside class="rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#4E5B4C] sm:p-6">
          <p><span class="text-[#263E34]">A guide to the official rules, checked against GOV.UK on ${GRANTS_CHECKED_ON}.</span> Each scheme makes the final decision, and some depend on your council having funding left. Schemes change, so check the official page before you commit to any work. The Energy Company Obligation (ECO4) closes on 31 December 2026 and isn’t included. Your answers stay in your browser: nothing is sent to Hobwell or anyone else.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const form = $('grants-form');
            const LINK = '${link}';
            const ext = (url, label) => ' <a href="' + url + '" target="_blank" rel="noopener noreferrer" class="' + LINK + '">' + label + '<span class="sr-only"> (opens in a new tab)</span></a>';
            const row = (iconName, title, body, tone) => '<div class="flex items-start gap-3 py-4"><span class="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' + tone + '"><i data-lucide="' + iconName + '" style="width:16px;height:16px"></i></span><div class="flex flex-col gap-1"><p class="text-[15px] text-[#263E34]">' + title + '</p><p class="text-[15px] leading-relaxed text-[#4E5B4C]">' + body + '</p></div></div>';
            const YES = 'bg-[#244B3D] text-[#FFFFFF]', MAYBE = 'bg-[#FAF0DF] text-[#5C4A2E]', NO = 'bg-[#F0F3E9] text-[#244B3D]';
            const NAMES = ['nation', 'tenure', 'heating', 'income', 'epc', 'disability'];
            const BUS = 'https://www.gov.uk/apply-boiler-upgrade-scheme';
            const WHLG = 'https://www.gov.uk/apply-warm-homes-local-grant';
            const DFG = 'https://www.gov.uk/disabled-facilities-grants';
            const VAT = 'https://www.gov.uk/guidance/vat-on-energy-saving-materials-and-heating-equipment-notice-7086';
            const ELSEWHERE = {
              scotland: ['Home Energy Scotland', 'https://www.homeenergyscotland.org/'],
              wales: ['the Welsh Government’s Nest scheme', 'https://www.gov.wales/get-help-energy-efficiency-your-home-nest'],
              ni: ['nidirect', 'https://www.nidirect.gov.uk/articles/energy-saving-grants-your-area'],
            };
            let jobs = [];

            const answers = () => Object.fromEntries(NAMES.map(n => [n, form.querySelector('input[name="' + n + '"]:checked')?.value]));

            function assess(a) {
              const out = [];
              // Boiler Upgrade Scheme: England and Wales, owners (including landlords), replacing fossil fuel or electric heating.
              {
                let r;
                if (a.nation === 'scotland' || a.nation === 'ni') r = { status: 'no', why: 'Only for homes in England and Wales.' + (ELSEWHERE[a.nation] ? ' Ask ' + ELSEWHERE[a.nation][0] + ' about help with a heat pump.' + ext(ELSEWHERE[a.nation][1], 'Find out more') : '') };
                else if (a.tenure === 'social') r = { status: 'no', why: 'Social housing can’t get this grant. Your landlord may have its own plans for heat pumps.' };
                else if (a.tenure === 'private') r = { status: 'no', why: 'Only the owner can apply. Your landlord can (the scheme is open to landlords), so it’s worth asking them.' };
                else if (a.heating === 'low') r = { status: 'no', why: 'The grant only replaces gas, oil, LPG or electric heating, not an existing heat pump or biomass boiler.' };
                else {
                  const extra = a.heating === 'oil';
                  r = {
                    status: a.heating === 'unsure' ? 'maybe' : 'yes',
                    title: 'Boiler Upgrade Scheme: ' + (extra ? '£9,000' : '£7,500') + ' off a heat pump',
                    body: (a.heating === 'unsure' ? 'You qualify if your current heating is gas, oil, LPG or electric. ' : '') +
                      (extra ? '£7,500 towards an air or ground source heat pump, plus an extra £1,500 until 31 March 2027 because your home is heated by oil or LPG (as long as there’s no mains gas connection). ' : '£7,500 towards an air or ground source heat pump. ') +
                      'Or £2,500 for an air-to-air heat pump, or £5,000 for a biomass boiler in a rural home off the gas grid. Any income. Your MCS-certified installer applies for you and takes the grant off the price; the work must be done within 120 days of applying.' + ext(BUS, 'Official details'),
                    job: 'Air source heat pump installation, using the Boiler Upgrade Scheme grant (MCS-certified installer needed).',
                  };
                }
                out.push({ name: 'Boiler Upgrade Scheme', icon: 'flame', ...r });
              }
              // Warm Homes: Local Grant: England, privately owned or rented, EPC D-G, low income (or postcode or benefits).
              {
                let r;
                if (a.nation !== 'england') r = { status: 'no', why: 'Only for homes in England.' + (ELSEWHERE[a.nation] ? ' In ' + (a.nation === 'ni' ? 'Northern Ireland' : a.nation[0].toUpperCase() + a.nation.slice(1)) + ', ask ' + ELSEWHERE[a.nation][0] + ' about free or cheaper upgrades.' + ext(ELSEWHERE[a.nation][1], 'Find out more') : '') };
                else if (a.tenure === 'social') r = { status: 'no', why: 'Not for council or housing association homes. Social landlords get separate funding for upgrades, so ask yours.' };
                else if (a.epc === 'ac') r = { status: 'no', why: 'Only for homes rated D, E, F or G. Yours is already rated A to C.' };
                else {
                  const sure = a.income === 'low' && a.epc === 'dg';
                  const ifs = [];
                  if (a.epc === 'unknown') ifs.push('your home is rated D to G (you can check when you apply)');
                  if (a.income === 'high') ifs.push('you live in a qualifying postcode area or someone gets certain benefits (income over £36,000 usually doesn’t qualify)');
                  if (a.income === 'unsure') ifs.push('your household income is £36,000 or less, or you get certain benefits or live in a qualifying postcode');
                  r = {
                    status: sure ? 'yes' : 'maybe',
                    title: 'Warm Homes: Local Grant: free upgrades from your council',
                    body: (ifs.length ? 'You may qualify if ' + ifs.join(', and if ') + '. ' : '') + 'The council surveys your home and pays for improvements such as loft, wall or underfloor insulation, solar panels, smart controls or an air source heat pump. You pay nothing' + (a.tenure === 'private' ? ', though your landlord may need to pay towards some of it' : '') + '. It depends on your council having funding. Apply through the Home Energy Advice service, or call 0800 098 7950.' + ext(WHLG, 'Check and apply'),
                    job: 'Home energy upgrades (insulation, solar or heat pump), possibly funded by the Warm Homes: Local Grant.',
                  };
                }
                out.push({ name: 'Warm Homes: Local Grant', icon: 'house', ...r });
              }
              // Disabled Facilities Grant: council grant for adaptations, means-tested; not in Scotland.
              {
                let r;
                if (a.disability === 'no') r = { status: 'no', why: 'Only for changes someone needs because of a disability or age-related needs.' };
                else if (a.nation === 'scotland') r = { status: 'no', why: 'Not available in Scotland. Your council can help with equipment and adaptations instead.' + ext('https://www.gov.scot/policies/independent-living/housing-adaptations/', 'Find out more') };
                else {
                  const max = { england: '£30,000', wales: '£36,000', ni: '£25,000' }[a.nation];
                  r = {
                    status: 'yes',
                    title: 'Disabled Facilities Grant: up to ' + max + ' from your council',
                    body: 'For changes like ramps, wider doors, a stairlift, a level-access shower or a downstairs bedroom. Owners, tenants and landlords can apply. How much you get depends on household income and savings over £6,000 (not for a disabled child under 18), and it doesn’t affect benefits. Don’t start the work before the council approves your application, or you may get nothing.' + ext(DFG, 'Official details'),
                    job: 'Home adaptations for disability (for example a level-access shower or ramp), using a Disabled Facilities Grant.',
                  };
                }
                out.push({ name: 'Disabled Facilities Grant', icon: 'accessibility', ...r });
              }
              // 0% VAT applies to everyone having energy-saving materials installed in their home.
              out.push({
                name: '0% VAT on energy-saving work', icon: 'percent', status: 'yes',
                title: 'No VAT on energy-saving installations until 31 March 2027',
                body: 'Heat pumps, insulation, solar panels and batteries fitted in your home are charged 0% VAT instead of 20%, whoever you are. Your installer applies it on the bill, so check it’s there.' + ext(VAT, 'Official details'),
              });
              return out;
            }

            function render() {
              const a = answers();
              const missing = NAMES.filter(n => !a[n]).length;
              if (missing) { $('grants-status').textContent = 'Answer ' + (missing === 6 ? 'all six' : 'the remaining ' + missing) + ' to see your results.'; $('grants-result').hidden = true; return; }
              $('grants-status').textContent = '';
              const results = assess(a);
              const fit = results.filter(r => r.status !== 'no');
              const other = results.filter(r => r.status === 'no');
              const likely = fit.filter(r => r.status === 'yes' && r.job).length;
              $('grants-title').textContent = likely ? 'You may qualify for ' + likely + ' grant' + (likely === 1 ? '' : 's') + ', plus the VAT saving' : 'Grants that may apply to you';
              $('grants-rows').innerHTML = fit.map(r => row(r.icon, r.title + (r.status === 'maybe' ? ' <span class="ml-1 rounded-full bg-[#FAF0DF] px-2.5 py-0.5 text-xs text-[#5C4A2E]">Maybe</span>' : ''), r.body, r.status === 'yes' ? YES : MAYBE)).join('');
              $('grants-other').innerHTML = other.map(r => row('circle-x', r.name, r.why, NO)).join('');
              $('grants-other-wrap').hidden = !other.length;
              jobs = fit.map(r => r.job).filter(Boolean);
              $('grants-result').hidden = false;
              if (window.lucide) lucide.createIcons();
              if (window.va) window.va('event', { name: 'grants_checked', nation: a.nation, likely, bus: results[0].status, whlg: results[1].status });
            }

            form.addEventListener('change', () => {
              const wasHidden = $('grants-result').hidden;
              render();
              if (wasHidden && !$('grants-result').hidden) $('grants-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
            });

            // Hands the job to the brief page, like the other tools; nothing is sent until they post it there.
            $('grants-post').addEventListener('click', () => {
              try {
                sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: jobs[0] || 'Energy-saving work on my home.', postcode: '', trade: 'Not specified', range: null, area: '', createdAt: Date.now() }));
                sessionStorage.removeItem('hobwell-brief-draft-v1');
                sessionStorage.removeItem('hobwell-review-brief-v1');
              } catch {}
              location.href = '/brief';
            });
          })();
        </script>`
}
