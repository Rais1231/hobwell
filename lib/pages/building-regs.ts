import 'server-only'
import { escapeHtml, safeJson } from '@/lib/page-template'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/building-regs: "Do I need Building Regulations approval?" for common home jobs in England, and who
// must (or should) do the work. Plain guidance from the Building Regulations 2010 and the Gas Safety (Installation
// and Use) Regulations 1998, not legal advice; every result points people to their council's building control.

type Outcome = {
  /** Building Regulations: needed, usually not, or it depends on the details. */
  regs: 'yes' | 'no' | 'depends'
  regsText: string
  /** Who should do it. `legal` marks a legal requirement rather than a recommendation. */
  who: string
  legal?: boolean
  planning?: string
  /** Planning permission is definitely needed, so the result shows a second badge. */
  planningNeeded?: boolean
}

type Job = {
  id: string
  label: string
  icon: string
  /** The brief page's trade, so "Post this job" starts in the right place. */
  trade: string
  example: string
  question?: { text: string; yes: Outcome; no: Outcome; /** "Not sure" counts as yes unless set. */ unsure?: 'yes' | 'no' }
  outcome?: Outcome
}

const GAS_SAFE = 'By law, only a Gas Safe registered engineer can install, move, service or repair gas appliances. Ask to see their Gas Safe ID card and check the back lists the work, such as boilers or cookers.'
const ELECTRICIAN = 'An electrician registered with a competent person scheme, such as NICEIC, NAPIT or ELECSA. It isn’t a legal requirement, but they can certify the work themselves, which is the simplest way to stay within the rules.'
const BUILDER = 'A builder used to working with building control. For structural work you’ll usually also need a structural engineer’s calculations.'

const JOBS: Job[] = [
  {
    id: 'boiler',
    label: 'New or replacement gas boiler',
    icon: 'flame',
    trade: 'Heating & boilers',
    example: 'Replace our old gas boiler with a new combi boiler.',
    outcome: {
      regs: 'yes',
      regsText: 'Yes, it’s notifiable. A Gas Safe engineer registers the installation with building control for you, and you should then receive a Building Regulations compliance certificate. Keep it: you’ll need it when you sell.',
      who: GAS_SAFE,
      legal: true,
    },
  },
  {
    id: 'gas-repair',
    label: 'Gas boiler service or repair, gas hob or fire',
    icon: 'wrench',
    trade: 'Heating & boilers',
    example: 'Service our gas boiler and check the gas hob.',
    outcome: { regs: 'no', regsText: 'No. Servicing, repairs and fitting a gas hob or cooker aren’t notifiable building work.', who: GAS_SAFE, legal: true },
  },
  {
    id: 'electrics',
    label: 'Electrical work',
    icon: 'zap',
    trade: 'Electrical',
    example: 'Add new sockets and replace the fuse box.',
    question: {
      text: 'Does it involve a new circuit, a new fuse box (consumer unit), or work close to the bath or shower in a bathroom?',
      yes: {
        regs: 'yes',
        regsText: 'Yes, it’s notifiable under Part P. A registered electrician certifies the work and notifies building control, and you get a certificate. If your electrician isn’t registered, you must tell building control before work starts.',
        who: ELECTRICIAN,
      },
      no: {
        regs: 'no',
        regsText: 'Usually not. Replacing sockets, switches and light fittings, or adding a socket to an existing circuit away from the bath or shower, isn’t notifiable. It must still be done safely, to the wiring regulations (BS 7671).',
        who: ELECTRICIAN,
      },
    },
  },
  {
    id: 'ev',
    label: 'Electric car charger',
    icon: 'plug-zap',
    trade: 'Electrical',
    example: 'Fit an electric car charger on the front of the house.',
    outcome: {
      regs: 'yes',
      regsText: 'Yes. A charger needs its own new circuit, which is notifiable under Part P. A registered electrician certifies it and notifies building control.',
      who: ELECTRICIAN,
      planning: 'Usually permitted development for a wall charger, but check with the council if your home is listed or the charger would face a road in a conservation area.',
    },
  },
  {
    id: 'windows',
    label: 'Replacement windows or external doors',
    icon: 'door-open',
    trade: 'Building',
    example: 'Replace four windows and the back door with new double glazing.',
    question: {
      text: 'Is it only the glass being replaced, in the existing frames?',
      unsure: 'no',
      yes: { regs: 'no', regsText: 'No. Replacing broken or misted glass in the existing frames isn’t notifiable.', who: 'A glazier. Any glass in doors, or low down near the floor, must be safety glass.' },
      no: {
        regs: 'yes',
        regsText: 'Yes. New windows and doors must meet Building Regulations for energy efficiency, ventilation and safety. A FENSA or CERTASS registered installer certifies the work; otherwise you need building control approval. Keep the certificate for when you sell.',
        who: 'An installer registered with FENSA or CERTASS, so the work is certified without a separate building control application.',
      },
    },
  },
  {
    id: 'extension',
    label: 'Extension, conservatory or porch',
    icon: 'house-plus',
    trade: 'Building',
    example: 'Build a single-storey rear extension for a bigger kitchen.',
    question: {
      text: 'Is it a conservatory or porch at ground level, under 30m², separated from the house by external doors, with no extra radiators off your main heating?',
      unsure: 'no',
      yes: {
        regs: 'no',
        regsText: 'Usually not. Small ground-floor conservatories and porches like this are exempt, as long as the glazing meets safety rules.',
        who: 'A builder or conservatory installer. Ask for safety glass throughout.',
        planning: 'Often permitted development, within size limits. Check the Planning Portal or ask the council first.',
      },
      no: {
        regs: 'yes',
        regsText: 'Yes. Extensions need Building Regulations approval before work starts, through a full plans application or a building notice to building control.',
        who: BUILDER,
        planning: 'Many single-storey rear extensions are permitted development, but there are limits on size and height. Check the Planning Portal or ask the council first.',
      },
    },
  },
  {
    id: 'loft',
    label: 'Loft conversion',
    icon: 'layers',
    trade: 'Building',
    example: 'Convert our loft into a bedroom with a dormer window.',
    outcome: {
      regs: 'yes',
      regsText: 'Yes. A loft conversion needs Building Regulations approval for the structure, fire escape, stairs and insulation, even when no planning permission is needed.',
      who: BUILDER,
      planning: 'Often permitted development in England within volume limits (40m³ for terraced houses, 50m³ for others), but not in conservation areas, and not for dormers on a roof slope facing the road.',
    },
  },
  {
    id: 'wall',
    label: 'Removing or moving an internal wall',
    icon: 'hammer',
    trade: 'Building',
    example: 'Knock through between the kitchen and dining room.',
    question: {
      text: 'Is the wall load-bearing? If you’re not sure, choose “Not sure”.',
      yes: {
        regs: 'yes',
        regsText: 'Yes. Removing a load-bearing wall is structural work, so you need building control approval, usually with a structural engineer’s calculations for the steel beam.',
        who: BUILDER,
      },
      no: {
        regs: 'no',
        regsText: 'Usually not, unless it affects a fire escape route: for example, opening a hallway into a room in a house with three or more storeys.',
        who: 'A builder or carpenter. Have someone check the wall really isn’t load-bearing before it comes down.',
      },
    },
  },
  {
    id: 'bathroom',
    label: 'New bathroom, or moving a toilet or shower',
    icon: 'bath',
    trade: 'Plumbing',
    example: 'Fit a new shower room in the spare bedroom.',
    question: {
      text: 'Does it involve new drainage (a new or moved toilet, or a bathroom where there wasn’t one)?',
      yes: {
        regs: 'yes',
        regsText: 'Yes. New drainage and new bathrooms are covered by Building Regulations, including drainage, ventilation and the electrics. Tell building control before work starts, unless each installer certifies their own part.',
        who: 'A plumber for the drainage and water, and a registered electrician for any electrical work near the bath or shower.',
      },
      no: {
        regs: 'no',
        regsText: 'Usually not. Replacing a bath, basin or toilet in the same place isn’t notifiable. Electrical work close to the bath or shower still is.',
        who: 'A plumber, plus a registered electrician for any new lighting, shaver points or fans near the bath or shower.',
      },
    },
  },
  {
    id: 'kitchen',
    label: 'New kitchen',
    icon: 'cooking-pot',
    trade: 'Building',
    example: 'Fit a new kitchen: units, worktops, sink and appliances.',
    outcome: {
      regs: 'depends',
      regsText: 'Not for the units and worktops. Some parts are covered: new electrical circuits (Part P), and any new drainage. A gas hob or cooker must be connected by a Gas Safe engineer.',
      who: 'A kitchen fitter, with a registered electrician for new circuits and a Gas Safe engineer for any gas.',
    },
  },
  {
    id: 'stove',
    label: 'Wood burner or multi-fuel stove',
    icon: 'heater',
    trade: 'Heating & boilers',
    example: 'Install a wood burning stove in the living room fireplace.',
    outcome: {
      regs: 'yes',
      regsText: 'Yes, under Part J. A HETAS registered installer certifies the work and notifies building control; otherwise apply to building control before work starts. In a Smoke Control Area you can only burn authorised fuels unless the stove is Defra-exempt.',
      who: 'A HETAS registered installer, so the stove, flue and certificate are done in one go.',
    },
  },
  {
    id: 'roof',
    label: 'Re-roofing',
    icon: 'house',
    trade: 'Roofing',
    example: 'Replace the tiles on the back of the roof.',
    question: {
      text: 'Are you replacing the covering on more than a quarter of the roof?',
      yes: {
        regs: 'yes',
        regsText: 'Yes. Renewing more than 25% of a roof’s covering is notifiable and usually means adding insulation to meet energy rules. A roofer in a competent person scheme can certify it; otherwise tell building control.',
        who: 'A roofer registered with a competent person scheme, such as the NFRC’s CompetentRoofer.',
      },
      no: { regs: 'no', regsText: 'Usually not. Repairs to less than a quarter of the roof, in similar materials, aren’t notifiable.', who: 'A roofer. Ask about scaffolding, and who removes the old materials.' },
    },
  },
  {
    id: 'fence',
    label: 'Fence, gate or garden wall',
    icon: 'fence',
    trade: 'Gardening & landscaping',
    example: 'Replace six fence panels and two posts along the back garden.',
    question: {
      text: 'Will it be over 2m high, or over 1m next to a road or its pavement?',
      unsure: 'no',
      yes: { regs: 'no', regsText: 'No, Building Regulations don’t apply to fences and garden walls.', who: 'A fencer or landscaper.', planning: 'You’ll need planning permission for a fence, gate or wall this high. Apply to the council before building it.', planningNeeded: true },
      no: { regs: 'no', regsText: 'No, Building Regulations don’t apply to fences and garden walls.', who: 'A fencer or landscaper.', planning: 'Usually no planning permission needed at this height.' },
    },
  },
  {
    id: 'driveway',
    label: 'Paving a front garden or driveway',
    icon: 'car',
    trade: 'Gardening & landscaping',
    example: 'Pave the front garden to make a driveway for one car.',
    question: {
      text: 'Is it over 5m², with a surface water can’t drain through and no drainage to a lawn or border?',
      unsure: 'no',
      yes: { regs: 'no', regsText: 'No, Building Regulations don’t apply.', who: 'A driveway or paving specialist.', planning: 'You’ll need planning permission. Using a permeable surface, or draining it to a lawn or border, usually avoids that. A new dropped kerb always needs the council’s permission.', planningNeeded: true },
      no: { regs: 'no', regsText: 'No, Building Regulations don’t apply.', who: 'A driveway or paving specialist.', planning: 'Usually no planning permission needed. A new dropped kerb still needs the council’s permission.' },
    },
  },
]

export const BUILDING_REGS_JOBS = JOBS

/** A link that opens the checker on one job ("/tools/building-regs#boiler"), or on the job list. */
export const regsCheckerHref = (jobId?: string) => (jobId && JOBS.some(j => j.id === jobId) ? `/tools/building-regs#${jobId}` : '/tools/building-regs')

const choice = (name: string, value: string, label: string) =>
  `<label class="hb-choice flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-5 text-sm text-[#263E34] transition hover:border-[#929E73] has-[:checked]:border-[#244B3D] has-[:checked]:bg-[#244B3D] has-[:checked]:text-[#FFFFFF] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#DDE2D5]"><input type="radio" name="${name}" value="${value}" class="sr-only">${label}</label>`

export function buildingRegsBody() {
  const tiles = JOBS.map(
    j => `<label class="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-4 py-3 text-[15px] text-[#263E34] transition hover:border-[#929E73] has-[:checked]:border-[#244B3D] has-[:checked]:bg-[#F0F3E9] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#DDE2D5]"><input type="radio" name="regs-job" value="${j.id}" class="sr-only">${icon(j.icon, 18, 'text-[#244B3D]')}<span>${escapeHtml(j.label)}</span></label>`,
  ).join('')

  return `
        ${header('Free tool · England', 'Do I need Building Regulations approval?', 'Pick the job to see whether Building Regulations apply, who must or should do the work, and any planning catch. Takes under a minute, no account needed.')}
        <form id="regs-form" class="flex flex-col gap-8" novalidate>
          <fieldset class="flex flex-col gap-3">
            <legend class="text-lg font-normal tracking-tight">1. What’s the job?</legend>
            <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${tiles}</div>
          </fieldset>
          <fieldset id="regs-detail" hidden="" class="flex flex-col gap-3">
            <legend id="regs-detail-text" class="max-w-2xl text-lg font-normal leading-snug tracking-tight"></legend>
            <div class="mt-3 flex flex-wrap gap-2">${choice('regs-detail', 'yes', 'Yes')}${choice('regs-detail', 'no', 'No')}${choice('regs-detail', 'unsure', 'Not sure')}</div>
          </fieldset>
          <fieldset id="regs-listed" hidden="" class="flex flex-col gap-3">
            <legend class="max-w-2xl text-lg font-normal leading-snug tracking-tight"><span id="regs-listed-step">3</span>. Is your home listed, or in a conservation area?</legend>
            <div class="mt-3 flex flex-wrap gap-2">${choice('regs-listed', 'yes', 'Yes')}${choice('regs-listed', 'no', 'No')}${choice('regs-listed', 'unsure', 'Not sure')}</div>
          </fieldset>
        </form>

        <section id="regs-result" hidden="" aria-live="polite" aria-labelledby="regs-result-title" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 id="regs-result-title" class="text-xl font-normal tracking-tight"></h2>
            <span class="flex flex-wrap gap-2"><span id="regs-badge" class="rounded-full px-3.5 py-1.5 text-sm"></span><span id="regs-planning-badge" hidden="" class="rounded-full bg-[#FAF0DF] px-3.5 py-1.5 text-sm text-[#5C4A2E]">Planning permission needed</span></span>
          </div>
          <dl class="flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]">
            <div class="grid gap-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="text-sm text-[#465245]">Building Regulations</dt><dd id="regs-regs" class="text-[15px] leading-relaxed text-[#263E34]"></dd></div>
            <div class="grid gap-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="text-sm text-[#465245]">Who should do it</dt><dd class="text-[15px] leading-relaxed text-[#263E34]"><span id="regs-legal" hidden="" class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FAF0DF] px-3 py-1 text-xs text-[#5C4A2E]">${icon('scale', 14)}Legal requirement</span><span id="regs-who" class="block"></span></dd></div>
            <div id="regs-planning-row" class="grid gap-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="text-sm text-[#465245]">Planning</dt><dd id="regs-planning" class="text-[15px] leading-relaxed text-[#263E34]"></dd></div>
          </dl>
          <p id="regs-listed-note" hidden="" class="flex items-start gap-2.5 rounded-xl bg-[#FAF0DF] p-4 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('landmark', 18, 'mt-0.5')}<span></span></p>
          <div class="flex flex-wrap items-center gap-3">
            <button id="regs-post" type="button" class="${button}">Post this job free${icon('arrow-right', 16)}</button>
            <button id="regs-reset" type="button" class="${quiet}">Check another job</button>
          </div>
          <p class="text-sm leading-relaxed text-[#465245]">Your job goes to up to three nearby professionals whose ID and insurance we’ve checked, plus registrations like Gas Safe where the work needs them. Free to post, nothing booked until you choose.</p>
          <p class="text-sm leading-relaxed text-[#465245]">Once it’s done, keep the certificate: buyers’ conveyancers ask for it when you sell. See <a href="/guides/paperwork-to-keep-for-home-work" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">what paperwork to keep for work on your home</a>.</p>
        </section>

        <aside class="rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#465245] sm:p-6">
          <p><span class="text-[#263E34]">Guidance for England, not legal advice.</span> Wales is similar but differs for some electrical and energy work. Scotland needs a building warrant for most of this work, and Northern Ireland has its own rules. If you’re unsure, ask your council’s building control team before work starts: going ahead without approval can mean putting the work right later, and problems when you sell. The <a href="https://www.planningportal.co.uk/" rel="noopener" class="${link}">Planning Portal</a> has more detail on planning permission.</p>
        </aside>

        <script>
          (() => {
            const JOBS = ${safeJson(JOBS)};
            const $ = id => document.getElementById(id);
            const form = $('regs-form');
            const badge = { yes: ['Building Regs approval needed', 'bg-[#244B3D] text-[#FFFFFF]'], no: ['Building Regs: usually not needed', 'bg-[#F0F3E9] text-[#244B3D]'], depends: ['Building Regs: it depends', 'bg-[#FAF0DF] text-[#5C4A2E]'] };
            const LISTED = 'Listed buildings need listed building consent for most changes, inside and out, and conservation areas take away some permitted development rights. Check with your council before any work starts.';
            const LISTED_UNSURE = 'You can check whether your home is listed on the National Heritage List for England, and your council’s website shows its conservation areas. Either can mean extra permission is needed.';
            const value = name => (form.querySelector('input[name="' + name + '"]:checked') || {}).value;
            const clear = name => form.querySelectorAll('input[name="' + name + '"]').forEach(i => { i.checked = false; });
            const reveal = el => { if (el.hidden) { el.hidden = false; el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); } };
            let current = null;

            function outcome(job) {
              if (job.outcome) return job.outcome;
              const answer = value('regs-detail');
              if (!answer) return null;
              const resolved = answer === 'unsure' ? (job.question.unsure || 'yes') : answer;
              return job.question[resolved];
            }

            function render() {
              const job = JOBS.find(j => j.id === value('regs-job'));
              if (!job) return;
              if (job !== current) {
                current = job;
                clear('regs-detail');
                $('regs-detail').hidden = !job.question;
                if (job.question) $('regs-detail-text').textContent = '2. ' + job.question.text;
                $('regs-listed-step').textContent = job.question ? '3' : '2';
                $('regs-listed').hidden = true;
                $('regs-result').hidden = true;
                if (job.question) { reveal($('regs-detail')); return; }
              }
              const o = outcome(job);
              if (!o) { $('regs-result').hidden = true; return; }
              reveal($('regs-listed'));
              const listed = value('regs-listed');
              $('regs-result-title').textContent = job.label;
              const [text, tone] = badge[o.regs];
              $('regs-badge').textContent = text;
              $('regs-badge').className = 'rounded-full px-3.5 py-1.5 text-sm ' + tone;
              $('regs-regs').textContent = o.regsText;
              $('regs-who').textContent = o.who;
              $('regs-legal').hidden = !o.legal;
              $('regs-planning-badge').hidden = !o.planningNeeded;
              $('regs-planning-row').hidden = !o.planning;
              $('regs-planning').textContent = o.planning || '';
              const note = listed === 'yes' ? LISTED : listed === 'unsure' ? LISTED_UNSURE : '';
              $('regs-listed-note').hidden = !note;
              $('regs-listed-note').querySelector('span').textContent = note;
              if (listed === 'unsure') $('regs-listed-note').querySelector('span').insertAdjacentHTML('beforeend', ' <a href="/tools/listed-building-check" class="${link}">Check your postcode now</a>.');
              $('regs-post').dataset.job = job.id;
              const wasHidden = $('regs-result').hidden;
              $('regs-result').hidden = false;
              if (wasHidden && window.va) window.va('event', { name: 'regs_checked', job: job.id, regs: o.regs });
              if (wasHidden) reveal($('regs-result'));
            }

            form.addEventListener('change', render);
            // /tools/building-regs#boiler opens on that job, so guides and trade pages can link straight to the answer.
            const openFromHash = () => {
              // site-nav.js takes the #fragment off links to other pages and keeps it in sessionStorage until load
              // (so the page can glide to it), so a link from a guide arrives here without the hash.
              let id = location.hash.slice(1);
              if (!id) { try { id = sessionStorage.getItem('hobwell:scroll-to') || ''; } catch {} }
              const linked = JOBS.find(j => j.id === id);
              if (!linked) return;
              if (location.hash !== '#' + linked.id) history.replaceState(null, '', location.pathname + location.search + '#' + linked.id);
              form.querySelector('input[name="regs-job"][value="' + linked.id + '"]').checked = true;
              render();
              const next = linked.question ? $('regs-detail') : $('regs-listed');
              next.querySelector('input').focus({ preventScroll: true });
            };
            openFromHash();
            window.addEventListener('hashchange', openFromHash);
            $('regs-reset').addEventListener('click', () => {
              form.reset();
              current = null;
              ['regs-detail', 'regs-listed', 'regs-result'].forEach(id => { $(id).hidden = true; });
              form.querySelector('input[name="regs-job"]').focus();
            });
            // Hands the job to the brief page the same way the homepage does; nothing is posted until they send it.
            $('regs-post').addEventListener('click', () => {
              const job = JOBS.find(j => j.id === $('regs-post').dataset.job);
              if (!job) return;
              try {
                sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: job.example, postcode: '', trade: job.trade, range: null, area: '', createdAt: Date.now() }));
                sessionStorage.removeItem('hobwell-brief-draft-v1');
                // The brief page's current draft key: without clearing it, an earlier draft in this tab would win.
                sessionStorage.removeItem('hobwell-review-brief-v1');
              } catch {}
              location.href = '/brief';
            });
          })();
        </script>`
}

// New design (31 Dec 2026, runs/2026-12-31-tool-pages.md): same jobs, questions and answers; visible radio choices
// instead of hidden-radio pills; status badges in the site's three colours. buildingRegsBody above stays for rollback.
const newChoice = (name: string, value: string, label: string) =>
  `<label class="choice"><input type="radio" name="${name}" value="${value}"> <span>${label}</span></label>`

export function buildingRegsNewBody() {
  const tiles = JOBS.map(j => newChoice('regs-job', j.id, escapeHtml(j.label))).join('')
  const yesNo = (name: string) => `<div class="choice-grid">${newChoice(name, 'yes', 'Yes')}${newChoice(name, 'no', 'No')}${newChoice(name, 'unsure', 'Not sure')}</div>`
  return `
    <section class="section section--short" aria-label="Your job">
      <div class="container grid">
        <form id="regs-form" class="span-8 stack gap-6" novalidate>
          <fieldset class="stack gap-2">
            <legend class="h3">1. What’s the job?</legend>
            <div class="choice-grid">${tiles}</div>
          </fieldset>
          <fieldset id="regs-detail" class="stack gap-2" hidden>
            <legend id="regs-detail-text" class="h3"></legend>
            ${yesNo('regs-detail')}
          </fieldset>
          <fieldset id="regs-listed" class="stack gap-2" hidden>
            <legend class="h3"><span id="regs-listed-step">3</span>. Is your home listed, or in a conservation area?</legend>
            ${yesNo('regs-listed')}
          </fieldset>
        </form>
      </div>
    </section>

    <section id="regs-result" class="section section--short tint" aria-live="polite" aria-labelledby="regs-result-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="regs-result-title" class="h2"></h2>
          <p class="badge-row"><span id="regs-badge" class="badge"></span> <span id="regs-planning-badge" class="badge is-ask" hidden>Planning permission needed</span></p>
          <dl class="rows rows--long">
            <div><dt>Building Regulations</dt><dd id="regs-regs"></dd></div>
            <div><dt>Who should do it</dt><dd><span id="regs-legal" class="badge is-ask" hidden>Legal requirement</span> <span id="regs-who"></span></dd></div>
            <div id="regs-planning-row"><dt>Planning</dt><dd id="regs-planning"></dd></div>
          </dl>
          <p id="regs-listed-note" class="notice is-ask" hidden><span></span></p>
          <div class="stack gap-2 tier-block">
            <h3 class="h3">Get it done by the right person</h3>
            <p>Your job goes to up to 3 nearby professionals whose ID and insurance we’ve checked, plus registrations like Gas Safe where the work needs them. Free, and nothing is booked until you choose.</p>
            <div><button id="regs-post" type="button" class="btn btn-main">Get quotes for this job</button></div>
            <p><button id="regs-reset" type="button" class="plain link link-tap">Check another job</button></p>
          </div>
          <p>When it’s done, keep the certificate: buyers’ conveyancers ask for it when you sell. <a class="link" href="/guides/paperwork-to-keep-for-home-work">What paperwork to keep</a></p>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="regs-about">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="regs-about" class="h3">Where this applies</h2>
          <p>Guidance for England, not legal advice. Wales is similar but differs for some electrical and energy work. Scotland needs a building warrant for most of this work, and Northern Ireland has its own rules.</p>
          <p>If you’re unsure, ask your council’s building control team before work starts. Going ahead without approval can mean putting the work right later, and problems when you sell. The <a class="link" href="https://www.planningportal.co.uk/" target="_blank" rel="noopener noreferrer">Planning Portal<span class="sr-only"> (opens in a new tab)</span></a> has more on planning permission.</p>
        </div>
      </div>
    </section>`
}

export const buildingRegsNewScript = () => `<script>
          (() => {
            const JOBS = ${safeJson(JOBS)};
            const $ = id => document.getElementById(id);
            const form = $('regs-form');
            const badge = { yes: ['Building Regulations approval needed', 'is-ask'], no: ['Building Regulations: usually not needed', 'is-clear'], depends: ['Building Regulations: it depends', 'is-ask'] };
            const LISTED = 'Listed buildings need listed building consent for most changes, inside and out, and conservation areas take away some permitted development rights. Check with your council before any work starts.';
            const LISTED_UNSURE = 'You can check whether your home is listed on the National Heritage List for England, and your council’s website shows its conservation areas. Either can mean extra permission is needed.';
            const value = name => (form.querySelector('input[name="' + name + '"]:checked') || {}).value;
            const clear = name => form.querySelectorAll('input[name="' + name + '"]').forEach(i => { i.checked = false; });
            const reveal = el => { if (el.hidden) { el.hidden = false; el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); } };
            let current = null;

            function outcome(job) {
              if (job.outcome) return job.outcome;
              const answer = value('regs-detail');
              if (!answer) return null;
              const resolved = answer === 'unsure' ? (job.question.unsure || 'yes') : answer;
              return job.question[resolved];
            }

            function render() {
              const job = JOBS.find(j => j.id === value('regs-job'));
              if (!job) return;
              if (job !== current) {
                current = job;
                clear('regs-detail');
                $('regs-detail').hidden = !job.question;
                if (job.question) $('regs-detail-text').textContent = '2. ' + job.question.text;
                $('regs-listed-step').textContent = job.question ? '3' : '2';
                $('regs-listed').hidden = true;
                $('regs-result').hidden = true;
                if (job.question) { reveal($('regs-detail')); return; }
              }
              const o = outcome(job);
              if (!o) { $('regs-result').hidden = true; return; }
              reveal($('regs-listed'));
              const listed = value('regs-listed');
              $('regs-result-title').textContent = job.label;
              const [text, tone] = badge[o.regs];
              $('regs-badge').textContent = text;
              $('regs-badge').className = 'badge ' + tone;
              $('regs-regs').textContent = o.regsText;
              $('regs-who').textContent = o.who;
              $('regs-legal').hidden = !o.legal;
              $('regs-planning-badge').hidden = !o.planningNeeded;
              $('regs-planning-row').hidden = !o.planning;
              $('regs-planning').textContent = o.planning || '';
              const note = listed === 'yes' ? LISTED : listed === 'unsure' ? LISTED_UNSURE : '';
              $('regs-listed-note').hidden = !note;
              $('regs-listed-note').querySelector('span').textContent = note;
              if (listed === 'unsure') $('regs-listed-note').querySelector('span').insertAdjacentHTML('beforeend', ' <a href="/tools/listed-building-check" class="link">Check your postcode now</a>.');
              $('regs-post').dataset.job = job.id;
              const wasHidden = $('regs-result').hidden;
              $('regs-result').hidden = false;
              if (wasHidden && window.va) window.va('event', { name: 'regs_checked', job: job.id, regs: o.regs });
              if (wasHidden) reveal($('regs-result'));
            }

            form.addEventListener('change', render);
            // /tools/building-regs#boiler opens on that job, so guides and trade pages can link straight to the answer.
            const openFromHash = () => {
              // site-nav.js takes the #fragment off links to other pages and keeps it in sessionStorage until load
              // (so the page can glide to it), so a link from a guide arrives here without the hash.
              let id = location.hash.slice(1);
              if (!id) { try { id = sessionStorage.getItem('hobwell:scroll-to') || ''; } catch {} }
              const linked = JOBS.find(j => j.id === id);
              if (!linked) return;
              if (location.hash !== '#' + linked.id) history.replaceState(null, '', location.pathname + location.search + '#' + linked.id);
              form.querySelector('input[name="regs-job"][value="' + linked.id + '"]').checked = true;
              render();
              const next = linked.question ? $('regs-detail') : $('regs-listed');
              next.querySelector('input').focus({ preventScroll: true });
            };
            openFromHash();
            window.addEventListener('hashchange', openFromHash);
            $('regs-reset').addEventListener('click', () => {
              form.reset();
              current = null;
              ['regs-detail', 'regs-listed', 'regs-result'].forEach(id => { $(id).hidden = true; });
              form.querySelector('input[name="regs-job"]').focus();
            });
            // Hands the job to the brief page the same way the homepage does; nothing is posted until they send it.
            $('regs-post').addEventListener('click', () => {
              const job = JOBS.find(j => j.id === $('regs-post').dataset.job);
              if (!job) return;
              try {
                sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: job.example, postcode: '', trade: job.trade, range: null, area: '', createdAt: Date.now() }));
                sessionStorage.removeItem('hobwell-brief-draft-v1');
                // The brief page's current draft key: without clearing it, an earlier draft in this tab would win.
                sessionStorage.removeItem('hobwell-review-brief-v1');
              } catch {}
              location.href = '/brief';
            });
          })();
</script>`
