import 'server-only'
import { MATCH_FEE_BANDS, type Band } from '@/lib/match-fees'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { shareImage } from '@/lib/share-cards'

// /no-lead-fees: for tradespeople comparing Hobwell with paying for leads or a monthly listing.
// Every Hobwell fact here must match the business page and lib/matching.ts (3 professionals per brief, fee charged
// when a customer chooses, full refund if they don't reply within 7 days). Other sites are described by model only,
// never by name, and only in terms that hold for the model itself.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4'
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB')}`
const BANDS = Object.entries(MATCH_FEE_BANDS) as [Band, (typeof MATCH_FEE_BANDS)[Band]][]
const bandRange = (band: (typeof MATCH_FEE_BANDS)[Band], i: number) => {
  const from = i === 0 ? 0 : BANDS[i - 1][1].upToPounds
  return Number.isFinite(band.upToPounds) ? (from ? `£${from.toLocaleString('en-GB')} to £${band.upToPounds.toLocaleString('en-GB')}` : `Under £${band.upToPounds.toLocaleString('en-GB')}`) : `£${from.toLocaleString('en-GB')} and over`
}

const COMPARISON: [string, string, string, string][] = [
  ['When you pay', 'When a customer chooses your quote', 'For each lead, before you know if it’s real', 'Every month, whether or not work comes in'],
  ['If the customer goes quiet', 'Full refund if they don’t reply within 7 days', 'Depends on the site’s refund rules', 'You’ve still paid that month’s fee'],
  ['Who else gets the job', 'At most two other checked professionals', 'Often shared with several businesses', 'Customers browse many listings'],
  ['How the customer chooses', 'Quotes side by side, without business names, on price, checks and track record', 'Often whoever replies first', 'Reviews, ratings and where you appear in the list'],
  ['Paying to rank higher', 'Not possible', 'Varies', 'Often part of higher plans'],
  ['Monthly fee', 'None', 'Some sites charge one as well', 'Yes, it’s the main cost'],
]

const FAQS: [string, string][] = [
  ['When exactly do I pay?', 'Once, at the moment a customer chooses your quote, from the card you add when you join. That’s also when you receive their contact details. There’s nothing to pay when the job is done.'],
  ['What if the customer goes quiet after choosing me?', 'If they don’t reply to you within 7 days, one tap on your dashboard refunds the fee in full, as long as the customer hasn’t told us you’re in touch.'],
  ['How many other businesses quote on the same job?', 'Each brief goes to at most three checked professionals who cover the postcode, so you’re never one of a crowd.'],
  ['Do I just compete on price?', 'No. The customer sees each quote without the business name until they choose, next to your checks and Hobwell track record. Nobody can pay to appear higher.'],
  ['What do you check before I get briefs?', 'Your ID and public liability insurance, plus registrations like Gas Safe or an electrical competent person scheme where the work needs them. Checks that expire are paused until they’re renewed.'],
  ['Is there a contract or minimum term?', 'No. There’s no subscription, so there’s nothing to cancel. You can pause new briefs from your dashboard at any time.'],
]

function calculator() {
  const fees = Object.fromEntries(BANDS.map(([key, b]) => [key, b.pence]))
  const options = BANDS.map(([key, b], i) => `<option value="${key}"${key === 'standard' ? ' selected' : ''}>${escapeHtml(bandRange(b, i))} (${pounds(b.pence)} fee)</option>`).join('')
  const field = 'mt-1.5 w-full rounded-lg border border-[#EADFC6] bg-[#FFFFFF] px-3 py-2 text-[15px] tabular-nums text-[#1E4A3E] outline-none transition focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'
  return `
      <section aria-labelledby="calc-title" class="border-y border-[#EADFC6] bg-[#FBF1DE] py-10 sm:py-12">
        <div class="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <h2 id="calc-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">What your leads really cost</h2>
            <p class="mt-3 max-w-md text-[15px] leading-relaxed text-[#5C6B65]">Put in a typical month. We’ll show what you spend now, what went on leads that went nowhere, and what the same jobs would cost on Hobwell.</p>
            <form id="calc" class="mt-6 grid gap-4 sm:grid-cols-2" novalidate>
              <label class="text-sm text-[#1E4A3E]">Leads you pay for a month<input name="leads" type="number" inputmode="numeric" min="0" max="1000" step="1" value="20" class="${field}"></label>
              <label class="text-sm text-[#1E4A3E]">Average cost per lead (£)<input name="cost" type="number" inputmode="decimal" min="0" max="500" step="0.5" value="15" class="${field}"></label>
              <label class="text-sm text-[#1E4A3E]">Jobs you win from them<input name="won" type="number" inputmode="numeric" min="0" max="1000" step="1" value="3" class="${field}"></label>
              <label class="text-sm text-[#1E4A3E]">Monthly membership fee (£)<input name="monthly" type="number" inputmode="decimal" min="0" max="2000" step="1" value="0" class="${field}"></label>
              <label class="text-sm text-[#1E4A3E] sm:col-span-2">Typical job size<select name="band" class="${field}">${options}</select></label>
            </form>
          </div>
          <div aria-live="polite" class="flex flex-col justify-center">
            <div class="grid grid-cols-2 gap-4">
              <div class="rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5">
                <p class="text-sm text-[#5C6B65]">You spend now</p>
                <p id="out-now" class="mt-2 text-4xl font-normal tabular-nums tracking-tight text-[#1E4A3E] sm:text-5xl">£300</p>
                <p id="out-per-job" class="mt-2 text-sm text-[#5C6B65]">£100 for each job you win</p>
              </div>
              <div class="rounded-2xl border border-[#1E4A3E] bg-[#1E4A3E] p-5 text-[#FFFFFF]">
                <p class="text-sm text-[#EADFC6]">Same jobs on Hobwell</p>
                <p id="out-hobwell" class="mt-2 text-4xl font-normal tabular-nums tracking-tight sm:text-5xl">£75</p>
                <p id="out-fee" class="mt-2 text-sm text-[#EADFC6]">3 × £25 match fee</p>
              </div>
            </div>
            <p id="out-wasted" class="mt-5 flex items-start gap-2 text-[15px] leading-relaxed text-[#1E4A3E]">${icon('circle-alert', 16, 'mt-1 text-[#2E6A56]')}<span>17 leads went nowhere this month. You paid £255 for them.</span></p>
            <p id="out-saving" class="mt-2 text-[15px] leading-relaxed text-[#1E4A3E]"></p>
            <p class="mt-4 text-xs leading-relaxed text-[#5C6B65]">An illustration, assuming you win the same number of jobs. On Hobwell you pay nothing for jobs you don’t win, and a fee is refunded in full if the customer doesn’t reply within 7 days.</p>
          </div>
        </div>
        <script>
          (() => {
            const FEES = ${safeJson(fees)};
            const form = document.getElementById('calc');
            const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
            const num = (name, max) => { const v = parseFloat(form.elements[name].value); return Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0; };
            const set = (id, text) => { document.getElementById(id).lastChild.textContent = text; };
            const update = () => {
              const leads = Math.round(num('leads', 1000));
              const typedWon = Math.round(num('won', 1000));
              const won = Math.min(typedWon, leads);
              const cost = num('cost', 500);
              const monthly = num('monthly', 2000);
              const fee = FEES[form.elements.band.value] / 100;
              const now = leads * cost + monthly;
              const hobwell = won * fee;
              const wasted = leads - won;
              document.getElementById('out-now').textContent = gbp(now);
              document.getElementById('out-per-job').textContent = won ? gbp(now / won) + ' for each job you win' : 'No jobs won from these leads';
              document.getElementById('out-hobwell').textContent = gbp(hobwell);
              document.getElementById('out-fee').textContent = won + ' × £' + fee + ' match fee';
              set('out-wasted', wasted ? wasted + (wasted === 1 ? ' lead' : ' leads') + ' went nowhere this month. You paid ' + gbp(wasted * cost) + ' for ' + (wasted === 1 ? 'it.' : 'them.') : 'Every lead turned into a job this month.');
              const saving = now - hobwell;
              const capped = typedWon > leads ? 'You can’t win more jobs than the leads you pay for, so this counts ' + won + '. ' : '';
              // Said plainly when Hobwell would cost more, so the comparison stays fair.
              const verdict = saving > 0
                ? 'That’s ' + gbp(saving) + ' a month, or ' + gbp(saving * 12) + ' a year, you’d keep.'
                : !won
                  ? ''
                  : saving === 0
                    ? 'At these numbers, both cost the same.'
                    : 'At these numbers, paying for leads costs ' + gbp(-saving) + ' a month less. Hobwell saves most when many leads don’t turn into work.';
              document.getElementById('out-saving').textContent = capped + verdict;
            };
            form.addEventListener('input', update);
            form.addEventListener('submit', event => event.preventDefault());
            update();
          })();
        </script>
      </section>`
}

export async function leadFeesPage(origin: string) {
  const template = await loadTemplate('town')
  const path = '/no-lead-fees'
  const tableRows = COMPARISON.map(([label, hobwell, perLead, membership]) => `
              <tr class="border-b border-[#EADFC6] align-top">
                <th scope="row" class="py-4 pr-4 text-left text-sm font-normal text-[#5C6B65]">${escapeHtml(label)}</th>
                <td class="bg-[#FBF1DE] px-4 py-4 text-[15px] text-[#1E4A3E]"><span class="flex items-start gap-2">${icon('check', 16, 'mt-1 text-[#1E4A3E]')}${escapeHtml(hobwell)}</span></td>
                <td class="px-4 py-4 text-[15px] text-[#5C6B65]">${escapeHtml(perLead)}</td>
                <td class="py-4 pl-4 text-[15px] text-[#5C6B65]">${escapeHtml(membership)}</td>
              </tr>`).join('')
  const feeRows = BANDS.map(([, b], i) => `<li class="flex items-baseline justify-between gap-4 border-t border-[#EADFC6] py-3"><span class="text-[15px] text-[#1E4A3E]">${escapeHtml(bandRange(b, i))}</span><span class="text-lg tabular-nums text-[#1E4A3E]">${pounds(b.pence)}</span></li>`).join('')
  const faqHtml = FAQS.map(([q, a]) => `<details class="group border-t border-[#EADFC6] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#1E4A3E] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#2E6A56] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5C6B65]">${escapeHtml(a)}</p></details>`).join('')
  const joinCta = `<a href="/business" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#16302A] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1E4A3E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A23B] focus-visible:ring-offset-2">Join Hobwell free${icon('arrow-right', 16)}</a>`

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'For trades & professionals', href: '/business' }, { name: 'No lead fees' }])}
      <section class="pb-12 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5C6B65]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>For tradespeople</p>
        <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 max-w-2xl text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-5xl">Stop paying for leads that go nowhere.</h1>
        <p class="mt-5 max-w-xl text-pretty text-[17px] leading-relaxed text-[#5C6B65]">On Hobwell you quote on clear briefs for free, and pay one fixed fee only when a customer chooses you. If they never reply, you get it back.</p>
        <div class="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          ${joinCta}
          <a href="#calc-title" class="border-b border-[#E9A23B] pb-0.5 text-sm text-[#1E4A3E]">Work out what you’d save</a>
        </div>
        <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#1E4A3E]">
          ${['No sign-up fee', 'No monthly fee', 'No per-lead fees', 'At most 3 quotes per job'].map(t => `<li class="flex items-center gap-2">${icon('check', 16, 'text-[#1E4A3E]')}${t}</li>`).join('')}
        </ul>
      </section>
      ${calculator()}

      <section aria-labelledby="compare-title" class="py-12">
        <h2 id="compare-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">How Hobwell compares</h2>
        <p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5C6B65]">Most sites that send trades work charge in one of two ways: per lead, or with a monthly listing. Here’s how they usually work next to Hobwell.</p>
        <div class="mt-6 overflow-x-auto">
          <table class="w-full min-w-[44rem] border-collapse">
            <caption class="sr-only">Hobwell compared with typical pay-per-lead sites and membership directories</caption>
            <thead>
              <tr class="border-b-2 border-[#1E4A3E] text-left">
                <th scope="col" class="w-[22%] py-3 pr-4 text-sm font-normal text-[#5C6B65]"><span class="sr-only">Question</span></th>
                <th scope="col" class="w-[30%] bg-[#1E4A3E] px-4 py-3 text-base font-normal text-[#FFFFFF]">Hobwell</th>
                <th scope="col" class="w-[24%] px-4 py-3 text-base font-normal text-[#1E4A3E]">Typical pay-per-lead site</th>
                <th scope="col" class="w-[24%] py-3 pl-4 text-base font-normal text-[#1E4A3E]">Typical membership directory</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <p class="mt-3 text-xs text-[#5C6B65]">Other sites’ prices and terms vary and change, so check their current terms before you compare.</p>
      </section>

      <section aria-labelledby="fees-title" class="grid gap-10 border-t border-[#EADFC6] py-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="fees-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">One fixed fee, set by the job’s size</h2>
          <p class="mt-3 max-w-md text-[15px] leading-relaxed text-[#5C6B65]">Charged once, when a customer chooses your quote. It’s never added to the customer’s price, and there’s nothing more to pay when the job is done.</p>
          <ul class="mt-5 max-w-md border-b border-[#EADFC6]">${feeRows}</ul>
        </div>
        <div>
          <h2 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">How it works</h2>
          <ol class="mt-5 flex flex-col">
            ${[
              ['Join free and get checked', 'We check your ID and public liability insurance, plus registrations like Gas Safe or your electrical scheme where the work needs them.'],
              ['Quote on briefs that fit', 'Clear briefs from homeowners in the areas you cover. Each one goes to at most three checked professionals.'],
              ['Pay only when you’re chosen', 'The fee is taken when a customer picks your quote, and that’s when you get their contact details.'],
            ].map(([t, d], i) => `<li class="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3 border-t border-[#EADFC6] py-4"><span class="text-sm tabular-nums text-[#2E6A56]">${i + 1}</span><div><p class="text-[15px] text-[#1E4A3E]">${t}</p><p class="mt-1 text-sm leading-relaxed text-[#5C6B65]">${d}</p></div></li>`).join('')}
          </ol>
          <p class="mt-4 text-sm"><a href="/join" class="${link}">More on joining Hobwell</a></p>
        </div>
      </section>

      <section aria-labelledby="faq-title" class="border-t border-[#EADFC6] py-12">
        <h2 id="faq-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em]">Questions</h2>
        <div class="mt-4 max-w-3xl border-b border-[#EADFC6]">${faqHtml}</div>
      </section>

      <section class="mb-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#EADFC6] bg-[#FBF1DE] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Only pay when you win the job</h2>
          <p class="mt-1 text-sm text-[#5C6B65]">No sign-up fee, no monthly fee, no per-lead fees.</p>
        </div>
        ${joinCta}
      </section>`

  return renderPage(
    template,
    {
      title: 'No lead fees: only pay when you win the job — Hobwell',
      description: 'Tired of paying for leads that go nowhere? On Hobwell, tradespeople quote for free and pay one fixed fee only when a customer chooses them, refunded if they never reply.',
      url: `${origin}${path}`,
      image: shareImage(origin, 'page', 'no-lead-fees'),
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'For trades & professionals', path: '/business' }, { name: 'No lead fees', path }]),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  )
}
