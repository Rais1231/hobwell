import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { shareImage } from '@/lib/share-cards'

// The standalone micro-tools under /tools/: each does one job well, works without an account, and links back to
// the rest of Hobwell. Shared layout pieces live here so the three pages look and behave alike.

export const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
export const field = 'mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'
export const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
export const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60'
export const quiet = 'inline-flex w-fit items-center gap-2 rounded-full border border-[#DDE2D5] px-4 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9] disabled:opacity-60'

export function header(eyebrow: string, title: string, intro: string) {
  return `
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>${escapeHtml(eyebrow)}</p>
          <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(title)}</h1>
          <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#465245]">${intro}</p>
        </div>`
}

const others: Record<string, { href: string; title: string; text: string }> = {
  'complaint-letter': { href: '/tools/complaint-letter', title: 'Complaint letter builder', text: 'A firm letter for poor or unfinished work, an unfair bill, a deposit back, or an unpaid invoice.' },
  'quote-analyser': { href: '/tools/quote-analyser', title: 'Quote and contract checker', text: 'Paste a quote and see what’s missing before you sign: VAT, payment terms, guarantees, certificates.' },
  'landlord-compliance': { href: '/tools/landlord-compliance', title: 'Landlord safety dates', text: 'When your gas safety check, EICR and EPC are next due in England, with calendar reminders.' },
  'mtd-check': { href: '/tools/mtd-check', title: 'Making Tax Digital checker', text: 'When MTD for Income Tax starts for you, and your quarterly deadlines.' },
  'building-regs': { href: '/tools/building-regs', title: 'Building Regulations checker', text: 'Whether a home job needs approval, a Gas Safe engineer or a registered electrician.' },
  'late-payment-interest': { href: '/tools/late-payment-interest', title: 'Late payment interest calculator', text: 'The statutory interest and fixed compensation you can claim when a business pays you late.' },
  'home-grants': { href: '/tools/home-grants', title: 'Home improvement grants checker', text: 'Heat pump, insulation and disability grants you may get, how much, and how to apply.' },
  'listed-building-check': { href: '/tools/listed-building-check', title: 'Planning restrictions checker', text: 'Listed, conservation area, green belt, flood zone, protected trees: eight official registers for your postcode, and what each means for work on your home.' },
  'builder-contract': { href: '/tools/builder-contract', title: 'Home work agreement', text: 'Agree the job, price and dates in plain English, with a record both sides confirm.' },
  'cis-vat-calculator': { href: '/tools/cis-vat-calculator', title: 'CIS & reverse-charge VAT calculator', text: 'What to invoice, what’s deducted and what you’re paid, for UK subcontractors.' },
  'company-watch': { href: '/tools/company-watch', title: 'Company status alerts', text: 'An email if a company you’ve paid or work with goes into insolvency or is being struck off.' },
}

/** Links to the other two micro-tools and the rest of the free tools. */
export function moreTools(current: string) {
  const items = Object.entries(others)
    .filter(([slug]) => slug !== current)
    .map(([, t]) => `<li><a href="${t.href}" class="flex h-full flex-col gap-1 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]"><span class="text-[15px] text-[#263E34]">${escapeHtml(t.title)}</span><span class="text-sm leading-relaxed text-[#465245]">${escapeHtml(t.text)}</span></a></li>`)
    .join('')
  return `
        <nav aria-labelledby="more-tools" class="flex flex-col gap-3 border-t border-[#DDE2D5] pt-8">
          <h2 id="more-tools" class="text-lg font-normal tracking-tight">More free tools</h2>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${items}<li><a href="/tools" class="flex h-full flex-col gap-1 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 transition hover:border-[#929E73]"><span class="text-[15px] text-[#263E34]">All free tools</span><span class="text-sm leading-relaxed text-[#465245]">Quote checker, home emergency card, your rights when a job goes wrong, and more.</span></a></li></ul>
        </nav>`
}

/** `wide` is for tools laid out as a form beside a live result, which need more than a reading width. */
export async function toolPage(meta: { slug: string; title: string; description: string; origin: string; wide?: boolean }, body: string) {
  const template = await loadTemplate('town')
  const url = `${meta.origin}/tools/${meta.slug}`
  const name = others[meta.slug]?.title ?? meta.title.replace(/ — Hobwell$/, '')
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${meta.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${meta.origin}/tools` },
        { '@type': 'ListItem', position: 3, name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name,
      description: meta.description,
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
      publisher: { '@type': 'Organization', name: 'Hobwell', url: meta.origin },
    },
  ]
  // The tool itself keeps to a reading width, so fields, notes and results are sized to what's in them rather than
  // stretched across a wide screen. "More free tools" below still uses the full width.
  return renderPage(template, { title: meta.title, description: meta.description, url, image: shareImage(meta.origin, 'page', meta.slug), jsonLd }, `<div class="flex flex-col gap-8 py-10"><div class="flex w-full ${meta.wide ? 'max-w-5xl' : 'max-w-3xl'} flex-col gap-8">${body}</div>${moreTools(meta.slug)}</div>`)
}

// ---------- Home work agreement ----------

export type AgreementDoc = {
  customerName: string
  businessName: string
  scope: string
  pricePence: number
  depositPence: number
  paymentTerms: string
  startOn: string | null
  finishBy: string | null
  guaranteeMonths: number
  materialsIncluded: boolean
  includesVat: boolean
  address?: string
  stages?: { label: string; pence: number }[] | null
}

// Two looks for the same clauses: 'old' (the old tool pages) and 'new' (the new design: tool page preview and the
// private record page /a/<id>). Only class names differ, so every copy of an agreement says the same thing.
type DocLook = 'old' | 'new'
const DOC_CLASS = {
  old: { quote: 'mt-2 block whitespace-pre-line rounded-lg bg-[#FAF9F6] p-3 text-[#263E34]', stages: 'mt-2 flex flex-col gap-1 rounded-lg bg-[#FAF9F6] p-3 text-[#263E34]', stage: 'flex justify-between gap-4', block: 'mt-2 block', strong: ' class="font-medium"' },
  new: { quote: 'doc-quote pre-line', stages: 'doc-quote doc-stages', stage: 'doc-stage', block: 'doc-block', strong: '' },
}
const stageList = (stages: { label: string; pence: number }[], e: (s: string) => string, look: DocLook = 'old') =>
  `<span class="${DOC_CLASS[look].stages}">${stages.map((s, i) => `<span class="${DOC_CLASS[look].stage}"><span>${look === 'new' ? '' : `${i + 1}. `}${e(s.label)}</span><span>${gbp(s.pence)}</span></span>`).join('')}</span>`
const STAGE_RULE = 'Each stage is paid once the business says it’s ready to be paid and the customer agrees the work for it is done.'

const gbp = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const longDate = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null)

/**
 * The agreement in plain English. The same clauses are built in the browser for the live preview
 * (AGREEMENT_SCRIPT below), so what people print and what's logged always match.
 */
export function agreementDocHtml(d: AgreementDoc, look: DocLook = 'old') {
  const e = escapeHtml
  const k = DOC_CLASS[look]
  const months = d.guaranteeMonths
  const clauses = [
    ['The work', `${e(d.businessName)} will carry out the following work for ${e(d.customerName)}${d.address ? ` at ${e(d.address)}` : ''}:<span class="${k.quote}">${e(d.scope)}</span>`],
    ['Price', `The total price is <strong${k.strong}>${gbp(d.pricePence)}</strong> ${d.includesVat ? 'including any VAT' : 'plus VAT'}, and ${d.materialsIncluded ? 'includes all materials' : 'does not include materials, which the customer will pay for separately'}. Nothing else will be charged unless agreed under “Changes” below.`],
    [
      'Payment',
      d.stages?.length
        ? `The price is paid in ${d.stages.length} stages. ${STAGE_RULE}${stageList(d.stages, e, look)}${d.paymentTerms ? `<span class="${k.block}">${e(d.paymentTerms)}</span>` : ''}`
        : `${d.depositPence ? `A deposit of ${gbp(d.depositPence)} is due before work starts. ` : ''}${d.paymentTerms ? e(d.paymentTerms) : `The ${d.depositPence ? 'balance' : 'price'} is due when the work is finished.`}`,
    ],
    ['Dates', d.startOn || d.finishBy ? [d.startOn ? `Work starts on ${longDate(d.startOn)}.` : '', d.finishBy ? `It will be finished by ${longDate(d.finishBy)}, unless something outside the business’s control gets in the way, in which case they’ll say so promptly.` : ''].filter(Boolean).join(' ') : 'Start and finish dates will be agreed in writing.'],
    ['Changes', 'Any change to the work or the price is agreed in writing (a message or email is fine) before it’s done.'],
    ['Standard of work', 'The work will be done with reasonable care and skill, using materials of satisfactory quality, as the Consumer Rights Act 2015 requires. The site will be kept safe and left tidy, and waste from the job taken away.'],
    ['Guarantee', months ? `The business guarantees its workmanship for ${months >= 12 && months % 12 === 0 ? `${months / 12} year${months === 12 ? '' : 's'}` : `${months} months`} after the work is finished. This is on top of the customer’s legal rights, not instead of them.` : 'The customer’s legal rights under the Consumer Rights Act 2015 apply.'],
    ['Cancelling', 'If this agreement is made at the customer’s home or away from the business’s premises, the customer has 14 days to cancel. If they ask for work to start within those 14 days and then cancel, they pay for the work done so far.'],
    ['Problems', 'Either side raises any problem in writing. The business gets a fair chance to put things right before anyone goes elsewhere.'],
  ]
  if (look === 'new')
    return `
          <article id="agreement-doc" class="agreement-doc stack gap-3" aria-labelledby="doc-title">
            <div class="stack gap-1">
              <h2 id="doc-title" class="h3">Home work agreement</h2>
              <p class="small">Between ${e(d.customerName)} (customer) and ${e(d.businessName)} (business)</p>
            </div>
            <ol class="doc-clauses">${clauses.map(([title, text], i) => `<li><h3 class="h4">${i + 1}. ${title}</h3><p>${text}</p></li>`).join('')}</ol>
            <p class="small">A plain-English template from Hobwell, not legal advice. For large or unusual jobs, consider having it checked.</p>
          </article>`
  return `
          <article id="agreement-doc" aria-labelledby="doc-title" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-6 text-[15px] leading-relaxed text-[#263E34] sm:p-8">
            <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DDE2D5] pb-4">
              <h2 id="doc-title" class="text-xl font-normal tracking-tight">Home work agreement</h2>
              <p class="text-sm text-[#465245]">Between ${e(d.customerName)} (customer) and ${e(d.businessName)} (business)</p>
            </div>
            <ol class="flex flex-col gap-3">${clauses.map(([title, text], i) => `<li><h3 class="text-sm uppercase tracking-widest text-[#465245]">${i + 1}. ${title}</h3><p class="mt-1">${text}</p></li>`).join('')}</ol>
            <p class="border-t border-[#DDE2D5] pt-4 text-xs text-[#465245]">A plain-English template from Hobwell, not legal advice. For large or unusual jobs, consider having it checked.</p>
          </article>`
}

const PRINT_STYLE = `<style>@media print { body * { visibility: hidden !important; } #agreement-doc, #agreement-doc * { visibility: visible !important; } #agreement-doc { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0 !important; } }</style>`

export function builderContractBody() {
  const text = (id: string, label: string, opts: { type?: string; max?: number; placeholder?: string; help?: string; required?: boolean; value?: string } = {}) =>
    `<div><label for="${id}" class="text-sm text-[#465245]">${label}</label><input id="${id}" type="${opts.type ?? 'text'}" ${opts.max ? `maxlength="${opts.max}"` : ''} ${opts.placeholder ? `placeholder="${opts.placeholder}"` : ''} ${opts.required ? 'required' : ''} ${opts.value ? `value="${opts.value}"` : ''} ${opts.type === 'number' ? 'inputmode="decimal" min="0" step="0.01"' : ''} class="${field}">${opts.help ? `<p class="mt-1.5 text-xs text-[#465245]">${opts.help}</p>` : ''}</div>`
  return `
        ${PRINT_STYLE}
        ${header('Free 60-second tool', 'Home work agreement', 'Write down what you’ve agreed for a home job, the work, the price, payment and dates, in plain English that both sides can read. Print it, save it as a PDF, or log it on Hobwell so you both have a record you’ve each confirmed.')}
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <form id="agreement-form" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6" novalidate>
            <div class="grid gap-4 sm:grid-cols-2">
              ${text('ag-customer', 'Customer’s name', { max: 80, required: true, placeholder: 'Jo Smith' })}
              ${text('ag-business', 'Business name', { max: 100, required: true, placeholder: 'Smith Building Ltd' })}
            </div>
            <div><label for="ag-scope" class="text-sm text-[#465245]">The work</label><textarea id="ag-scope" rows="5" maxlength="2000" required placeholder="Replace the bathroom suite (bath, basin, toilet), retile walls to ceiling height, new extractor fan. Customer supplies tiles." class="${field} leading-relaxed"></textarea><p class="mt-1.5 text-xs text-[#465245]">Be specific: what’s included, and anything that isn’t.</p></div>
            ${text('ag-address', 'Address of the work (optional)', { max: 200, help: 'Printed on your copy only. Never stored if you log the agreement on Hobwell.' })}
            <div class="grid gap-4 sm:grid-cols-2">
              ${text('ag-price', 'Total price (£)', { type: 'number', required: true })}
              ${text('ag-deposit', 'Deposit (£, optional)', { type: 'number', help: 'Keep deposits small, ideally for materials only.' })}
            </div>
            <div class="flex flex-wrap gap-x-6 gap-y-2">
              <label class="flex items-center gap-2 text-sm text-[#465245]"><input id="ag-vat" type="checkbox" checked class="h-4 w-4 accent-[#244B3D]">Price includes any VAT</label>
              <label class="flex items-center gap-2 text-sm text-[#465245]"><input id="ag-materials" type="checkbox" checked class="h-4 w-4 accent-[#244B3D]">Price includes materials</label>
            </div>
            <fieldset class="flex flex-col gap-3 rounded-xl border border-[#DDE2D5] p-4">
              <legend class="sr-only">Payment stages</legend>
              <label class="flex items-start gap-2 text-sm text-[#263E34]"><input id="ag-staged" type="checkbox" class="mt-0.5 h-4 w-4 accent-[#244B3D]"><span>Pay in stages<span class="block text-xs leading-relaxed text-[#465245]">Split the price into 2 to 5 payments, each paid once that part of the work is done. Once you’ve both confirmed, you each tick them off here.</span></span></label>
              <div id="ag-stages" hidden class="flex flex-col gap-2"></div>
              <div id="ag-stages-foot" hidden class="flex flex-wrap items-center justify-between gap-2">
                <button type="button" id="ag-stage-add" class="${quiet}">${icon('plus', 16)}Add a stage</button>
                <p id="ag-stages-sum" class="text-sm text-[#465245]"></p>
              </div>
            </fieldset>
            <div><label for="ag-terms" class="text-sm text-[#465245]">Payment terms (optional)</label><textarea id="ag-terms" rows="2" maxlength="600" placeholder="Half when the old bathroom is removed, the rest when it’s finished." class="${field} leading-relaxed"></textarea></div>
            <div class="grid gap-4 sm:grid-cols-3">
              ${text('ag-start', 'Start date', { type: 'date' })}
              ${text('ag-finish', 'Finish by', { type: 'date' })}
              <div><label for="ag-guarantee" class="text-sm text-[#465245]">Guarantee on workmanship</label><select id="ag-guarantee" class="${field}">${[[0, 'None beyond the law'], [3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years'], [60, '5 years'], [120, '10 years']].map(([v, l]) => `<option value="${v}"${v === 12 ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
            </div>
            <p id="ag-problems" role="status" hidden class="flex items-start gap-2 rounded-xl bg-[#FAF0DF] p-3 text-sm leading-relaxed text-[#5C4A2E]"></p>
            <div class="flex flex-wrap gap-2 border-t border-[#DDE2D5] pt-4">
              <button type="button" id="ag-print" class="${button}">${icon('printer', 16)}Print or save as PDF</button>
              <button type="button" id="ag-copy" class="${quiet}">${icon('copy', 16)}Copy text</button>
            </div>
            <section aria-labelledby="ag-log-title" class="flex flex-col gap-3 rounded-xl bg-[#F0F3E9] p-4">
              <h2 id="ag-log-title" class="text-[15px] text-[#263E34]">Log it on Hobwell (optional)</h2>
              <p class="text-sm leading-relaxed text-[#465245]">Get a private record link you both confirm from your own inboxes, so neither side can say later that something different was agreed. The record can’t be changed once anyone confirms it.</p>
              <fieldset class="flex flex-wrap gap-x-6 gap-y-2"><legend class="sr-only">I am</legend>
                <label class="flex items-center gap-2 text-sm"><input type="radio" name="ag-role" value="customer" checked class="h-4 w-4 accent-[#244B3D]">I’m the customer</label>
                <label class="flex items-center gap-2 text-sm"><input type="radio" name="ag-role" value="business" class="h-4 w-4 accent-[#244B3D]">I’m the business</label>
              </fieldset>
              <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div class="flex-1"><label for="ag-email" class="text-sm text-[#465245]">Your email</label><input id="ag-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div>
                <button type="button" id="ag-log" class="${button}">${icon('file-check', 16)}Log and confirm</button>
              </div>
              <p id="ag-status" role="status" class="text-sm text-[#465245]"></p>
            </section>
          </form>
          <div id="ag-preview" aria-live="polite">${agreementDocHtml({ customerName: 'the customer', businessName: 'the business', scope: 'Describe the work on the left.', pricePence: 0, depositPence: 0, paymentTerms: '', startOn: null, finishBy: null, guaranteeMonths: 12, materialsIncluded: true, includesVat: true })}</div>
        </div>
        <script>${AGREEMENT_SCRIPT}</script>
        <script>
          // Pre-filled from a link (e.g. "Going with this one?" on /quote-compare): ?business=&price=&deposit=&scope=
          (() => {
            const p = new URLSearchParams(location.search);
            const set = (id, value) => {
              const input = document.getElementById(id);
              if (!input || !value) return;
              input.value = value.slice(0, input.maxLength > 0 ? input.maxLength : 200);
              input.dispatchEvent(new Event('input', { bubbles: true }));
            };
            const amount = key => { const n = Number(p.get(key)); return n > 0 && n <= 100000 ? String(Math.round(n * 100) / 100) : ''; };
            set('ag-business', (p.get('business') || '').trim());
            set('ag-price', amount('price'));
            set('ag-deposit', amount('deposit'));
            set('ag-scope', (p.get('scope') || '').trim());
          })();
        </script>`
}

// The browser side of the agreement tool: builds the same clauses as agreementDocHtml for the live preview.
const AGREEMENT_SCRIPT = `
  (() => {
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const gbp = p => '£' + (p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const longDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null;
    const pence = id => { const n = Number($(id).value); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
    const amount = input => { const n = Number(input.value); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
    // Payment stages: rows of name + amount, starting with a typical three.
    const FIRST = ['Deposit, to book the job', 'Halfway', 'When it’s finished'];
    const stageRow = label => {
      const row = document.createElement('div');
      row.className = 'grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-2';
      row.innerHTML = '<label class="text-xs text-[#465245]">Stage<input data-stage-label maxlength="60" class="${field}"></label><label class="text-xs text-[#465245]">£<input data-stage-amount type="number" inputmode="decimal" min="0" step="0.01" class="${field}"></label><button type="button" data-stage-remove class="mb-1 rounded-full p-2 text-[#465245] hover:bg-[#F0F3E9]" aria-label="Remove this stage">×</button>';
      row.querySelector('[data-stage-label]').value = label;
      return row;
    };
    const stageRows = () => [...$('ag-stages').children];
    const staged = () => $('ag-staged').checked;
    $('ag-staged').addEventListener('change', () => {
      const on = staged();
      $('ag-stages').hidden = $('ag-stages-foot').hidden = !on;
      $('ag-deposit').disabled = on;
      if (on && !stageRows().length) FIRST.forEach(l => $('ag-stages').append(stageRow(l)));
    });
    $('ag-stage-add').addEventListener('click', () => { if (stageRows().length < 5) $('ag-stages').append(stageRow('')); render(); });
    $('ag-stages').addEventListener('click', event => {
      if (!event.target.closest('[data-stage-remove]') || stageRows().length <= 2) return;
      event.target.closest('.grid').remove();
      render();
    });
    const stagesData = () => staged() ? stageRows().map(r => ({ label: r.querySelector('[data-stage-label]').value.trim(), pence: amount(r.querySelector('[data-stage-amount]')) })) : null;
    const data = () => ({
      stages: stagesData(),
      customerName: $('ag-customer').value.trim(), businessName: $('ag-business').value.trim(), scope: $('ag-scope').value.trim(),
      address: $('ag-address').value.trim(), pricePence: pence('ag-price'), depositPence: pence('ag-deposit'), paymentTerms: $('ag-terms').value.trim(),
      startOn: $('ag-start').value || null, finishBy: $('ag-finish').value || null, guaranteeMonths: Number($('ag-guarantee').value),
      materialsIncluded: $('ag-materials').checked, includesVat: $('ag-vat').checked,
    });
    function clauses(d) {
      const c = d.customerName || 'the customer', b = d.businessName || 'the business', m = d.guaranteeMonths;
      return [
        ['The work', esc(b) + ' will carry out the following work for ' + esc(c) + (d.address ? ' at ' + esc(d.address) : '') + ':<span class="mt-2 block whitespace-pre-line rounded-lg bg-[#FAF9F6] p-3 text-[#263E34]">' + esc(d.scope || 'Describe the work on the left.') + '</span>'],
        ['Price', 'The total price is <strong class="font-medium">' + gbp(d.pricePence) + '</strong> ' + (d.includesVat ? 'including any VAT' : 'plus VAT') + ', and ' + (d.materialsIncluded ? 'includes all materials' : 'does not include materials, which the customer will pay for separately') + '. Nothing else will be charged unless agreed under “Changes” below.'],
        ['Payment', d.stages
          ? 'The price is paid in ' + d.stages.length + ' stages. ${STAGE_RULE}<span class="mt-2 flex flex-col gap-1 rounded-lg bg-[#FAF9F6] p-3 text-[#263E34]">' + d.stages.map((s, i) => '<span class="flex justify-between gap-4"><span>' + (i + 1) + '. ' + esc(s.label || 'Stage ' + (i + 1)) + '</span><span>' + gbp(s.pence) + '</span></span>').join('') + '</span>' + (d.paymentTerms ? '<span class="mt-2 block">' + esc(d.paymentTerms) + '</span>' : '')
          : (d.depositPence ? 'A deposit of ' + gbp(d.depositPence) + ' is due before work starts. ' : '') + (d.paymentTerms ? esc(d.paymentTerms) : 'The ' + (d.depositPence ? 'balance' : 'price') + ' is due when the work is finished.')],
        ['Dates', d.startOn || d.finishBy ? [d.startOn ? 'Work starts on ' + longDate(d.startOn) + '.' : '', d.finishBy ? 'It will be finished by ' + longDate(d.finishBy) + ', unless something outside the business’s control gets in the way, in which case they’ll say so promptly.' : ''].filter(Boolean).join(' ') : 'Start and finish dates will be agreed in writing.'],
        ['Changes', 'Any change to the work or the price is agreed in writing (a message or email is fine) before it’s done.'],
        ['Standard of work', 'The work will be done with reasonable care and skill, using materials of satisfactory quality, as the Consumer Rights Act 2015 requires. The site will be kept safe and left tidy, and waste from the job taken away.'],
        ['Guarantee', m ? 'The business guarantees its workmanship for ' + (m >= 12 && m % 12 === 0 ? (m / 12) + ' year' + (m === 12 ? '' : 's') : m + ' months') + ' after the work is finished. This is on top of the customer’s legal rights, not instead of them.' : 'The customer’s legal rights under the Consumer Rights Act 2015 apply.'],
        ['Cancelling', 'If this agreement is made at the customer’s home or away from the business’s premises, the customer has 14 days to cancel. If they ask for work to start within those 14 days and then cancel, they pay for the work done so far.'],
        ['Problems', 'Either side raises any problem in writing. The business gets a fair chance to put things right before anyone goes elsewhere.'],
      ];
    }
    // Terms that can't both be true. Printing and copying wait until they're fixed, as logging does.
    function problems(d) {
      const list = [];
      if (!d.stages && d.pricePence && d.depositPence > d.pricePence) list.push('The deposit (' + gbp(d.depositPence) + ') is more than the total price (' + gbp(d.pricePence) + ').');
      if (d.stages) {
        const sum = d.stages.reduce((n, s) => n + s.pence, 0);
        if (d.stages.some(s => s.label.length < 2)) list.push('Give every stage a name.');
        if (d.stages.some(s => !s.pence)) list.push('Give every stage an amount.');
        else if (d.pricePence && sum !== d.pricePence) list.push('The stages add up to ' + gbp(sum) + ', but the price is ' + gbp(d.pricePence) + '.');
      }
      if (d.startOn && d.finishBy && d.finishBy < d.startOn) list.push('The finish date is before the start date.');
      return list;
    }
    function render() {
      const d = data();
      const doc = document.getElementById('agreement-doc');
      doc.querySelector('p.text-sm').textContent = 'Between ' + (d.customerName || 'the customer') + ' (customer) and ' + (d.businessName || 'the business') + ' (business)';
      doc.querySelector('ol').innerHTML = clauses(d).map(([t, x], i) => '<li><h3 class="text-sm uppercase tracking-widest text-[#465245]">' + (i + 1) + '. ' + t + '</h3><p class="mt-1">' + x + '</p></li>').join('');
      if (d.stages) {
        const left = d.pricePence - d.stages.reduce((n, s) => n + s.pence, 0);
        $('ag-stages-sum').textContent = !d.pricePence ? 'Enter the total price first.' : left === 0 ? 'Adds up to the price.' : left > 0 ? gbp(left) + ' still to split' : gbp(-left) + ' more than the price';
        $('ag-stage-add').disabled = d.stages.length >= 5;
      }
      const issues = problems(d);
      const box = $('ag-problems');
      box.hidden = !issues.length;
      box.textContent = issues.length ? 'Check before printing: ' + issues.join(' ') : '';
      $('ag-print').disabled = $('ag-copy').disabled = issues.length > 0;
    }
    const form = $('agreement-form');
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
    $('ag-print').addEventListener('click', () => print());
    $('ag-copy').addEventListener('click', async () => {
      await navigator.clipboard?.writeText(document.getElementById('agreement-doc').innerText).catch(() => {});
      $('ag-copy').lastChild.textContent = 'Copied';
      setTimeout(() => { $('ag-copy').lastChild.textContent = 'Copy text'; }, 1500);
    });
    const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Please refresh the page and try again.', 'bad-names': 'Add both the customer’s name and the business name.', 'bad-scope': 'Describe the work in a sentence or more.', 'bad-price': 'Enter the total price.', 'bad-deposit': 'The deposit can’t be more than the price.', 'bad-stages': 'Use 2 to 5 stages, each with a name and at least £1, adding up to the price.', 'bad-dates': 'The finish date is before the start date.', 'bad-email': 'Enter a valid email address.', 'rate-limited': 'Too many requests just now. Please try again later.' };
    $('ag-log').addEventListener('click', async () => {
      const d = data();
      const status = $('ag-status');
      const email = $('ag-email').value.trim();
      if (!d.customerName || !d.businessName) { status.textContent = ERRORS['bad-names']; return; }
      if (d.scope.length < 10) { status.textContent = ERRORS['bad-scope']; return; }
      if (!d.pricePence) { status.textContent = ERRORS['bad-price']; return; }
      if (!d.stages && d.depositPence > d.pricePence) { status.textContent = ERRORS['bad-deposit']; return; }
      if (d.stages && problems(d).length) { status.textContent = problems(d).join(' '); return; }
      if (d.startOn && d.finishBy && d.finishBy < d.startOn) { status.textContent = ERRORS['bad-dates']; return; }
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = ERRORS['bad-email']; return; }
      $('ag-log').disabled = true;
      status.textContent = 'Saving…';
      try {
        const { address, stages, ...record } = d;
        const res = await fetch('/api/agreements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...record, price: d.pricePence / 100, deposit: stages ? 0 : d.depositPence / 100, stages: stages ? stages.map(s => ({ label: s.label, amount: s.pence / 100 })) : undefined, role: document.querySelector('input[name=ag-role]:checked').value, email }) });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Please try again.');
        const url = location.origin + body.path;
        status.innerHTML = 'Saved. Check ' + esc(email) + ' and confirm. Then send the other side this private link to confirm too: <a href="' + esc(body.path) + '" class="text-[#244B3D] underline underline-offset-4">' + esc(url) + '</a>';
      } catch (error) { status.textContent = error.message; $('ag-log').disabled = false; }
    });
  })();`

/** The private record of a logged agreement at /a/<id>. */
export function agreementRecordBody(a: import('@/lib/agreements').AgreementView, confirmRole: 'customer' | 'business' | null, token: string) {
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null)
  const side = (role: 'customer' | 'business') => {
    const s = a[role]
    const name = role === 'customer' ? a.customerName : a.businessName
    const label = role === 'customer' ? 'Customer' : 'Business'
    const state = s.confirmedAt
      ? `<span class="inline-flex items-center gap-1.5 text-[#244B3D]">${icon('badge-check', 16)}Confirmed on ${when(s.confirmedAt)}</span>`
      : s.pending
        ? `<span class="text-[#465245]">Confirmation email sent, not confirmed yet</span>`
        : `<span class="text-[#465245]">Not confirmed yet</span>`
    return `<li class="flex flex-col gap-1 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] p-4"><span class="text-xs uppercase tracking-widest text-[#465245]">${label}</span><span class="text-[15px] text-[#263E34]">${escapeHtml(name)}</span><span class="text-sm">${state}</span></li>`
  }
  const both = a.customer.confirmedAt && a.business.confirmedAt
  const open = (['customer', 'business'] as const).filter(r => !a[r].confirmedAt)
  const confirmBox = confirmRole && !a[confirmRole].confirmedAt
    ? `<section class="flex flex-col gap-3 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6"><h2 class="text-lg font-normal tracking-tight text-[#FFFFFF]">Confirm as the ${confirmRole}, ${escapeHtml(confirmRole === 'customer' ? a.customerName : a.businessName)}</h2><p class="text-[15px] leading-relaxed">Please read the agreement below first. Once you confirm, this record shows that you agreed, and when.</p><div class="flex flex-wrap items-center gap-3"><button type="button" id="rec-confirm" data-token="${escapeHtml(token)}" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFFFFF] px-5 py-3 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] disabled:opacity-60">${icon('check', 16)}I confirm I agree</button><p id="rec-confirm-status" role="status" class="text-sm"></p></div></section>`
    : ''
  const askBox = !confirmBox && open.length
    ? `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">Are you the ${open.length === 1 ? open[0] : 'customer or the business'}?</h2><p class="text-[15px] leading-relaxed text-[#263E34]">Read the agreement below, then confirm it from your own inbox.</p><form id="rec-ask" class="flex flex-col gap-3 sm:flex-row sm:items-end" novalidate>${open.length > 1 ? `<div><label for="rec-role" class="text-sm text-[#465245]">I’m the</label><select id="rec-role" class="${field}"><option value="customer">customer</option><option value="business">business</option></select></div>` : `<input type="hidden" id="rec-role" value="${open[0]}">`}<div class="flex-1"><label for="rec-email" class="text-sm text-[#465245]">Your email</label><input id="rec-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div><button type="submit" class="${button}">Email me a link to confirm</button></form><p id="rec-ask-status" role="status" class="text-sm text-[#465245]"></p></section>`
    : ''
  // Payment stages: where the job is, and (with a fresh link from their own inbox) that side's ticks.
  const stages = a.stages ?? []
  const actRole = both && confirmRole && a[confirmRole].confirmedAt ? confirmRole : null
  const paidPence = stages.reduce((n, s, i) => n + (a.stageMarks[i]?.paidAt ? s.pence : 0), 0)
  const stageRow = (s: { label: string; pence: number }, i: number) => {
    const m = a.stageMarks[i] ?? {}
    const tick = (on: string | undefined, yes: string, no: string) =>
      on ? `<span class="inline-flex items-center gap-1.5 text-[#244B3D]">${icon('circle-check', 16)}${yes} ${when(on)}</span>` : `<span class="inline-flex items-center gap-1.5 text-[#465245]">${icon('circle-dashed', 16)}${no}</span>`
    const action =
      actRole === 'business' && !m.readyAt
        ? `<button type="button" data-stage="${i}" class="${quiet}">${icon('check', 16)}Mark ready to be paid</button>`
        : actRole === 'customer' && !m.paidAt
          ? `<button type="button" data-stage="${i}" class="${quiet}">${icon('check', 16)}Mark as paid</button>`
          : ''
    return `<li class="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex flex-col gap-1"><span class="text-[15px] text-[#263E34]">${i + 1}. ${escapeHtml(s.label)} <span class="text-[#465245]">· ${gbp(s.pence)}</span></span><span class="flex flex-wrap gap-x-5 gap-y-1 text-sm">${tick(m.readyAt, 'Ready to be paid', 'Not ready yet')}${tick(m.paidAt, 'Paid', 'Not paid yet')}</span></div>
              ${action}
            </li>`
  }
  const stagesBox = stages.length
    ? `<section aria-labelledby="stages-title" class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <div class="flex flex-wrap items-baseline justify-between gap-2"><h2 id="stages-title" class="text-lg font-normal tracking-tight">Payment stages</h2><p class="text-sm text-[#465245]">${gbp(paidPence)} of ${gbp(a.pricePence)} paid</p></div>
            <p class="text-sm leading-relaxed text-[#465245]">${both ? 'The business marks each stage ready to be paid, and the customer marks it paid. Ticks can’t be undone, and the other side gets an email each time.' : 'Once both sides have confirmed, you each tick off the stages here.'}</p>
            <ul class="divide-y divide-[#EEF0E9]">${stages.map(stageRow).join('')}</ul>
            ${actRole ? `<p id="stage-status" role="status" class="text-sm text-[#465245]"></p>` : both ? `<form id="stage-ask" class="mt-2 flex flex-col gap-3 border-t border-[#EEF0E9] pt-4 sm:flex-row sm:items-end" novalidate><div><label for="stage-role" class="text-sm text-[#465245]">Update a stage: I’m the</label><select id="stage-role" class="${field}"><option value="customer">customer</option><option value="business">business</option></select></div><div class="flex-1"><label for="stage-email" class="text-sm text-[#465245]">The email you confirmed with</label><input id="stage-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div><button type="submit" class="${button}">Email me a link</button></form><p id="stage-ask-status" role="status" class="text-sm text-[#465245]"></p>` : ''}
          </section>`
    : ''
  return `
        ${PRINT_STYLE}
        ${header('Logged on Hobwell', both ? 'Agreed by both sides' : 'Home work agreement', `Logged on ${when(a.createdAt)}. The terms below can’t be changed. Only people with this link can see it.`)}
        <ul class="grid gap-3 sm:grid-cols-2">${side('customer')}${side('business')}</ul>
        ${confirmBox}${askBox}${stagesBox}
        ${agreementDocHtml(a)}
        <div class="flex flex-wrap gap-2"><button type="button" onclick="print()" class="${quiet}">${icon('printer', 16)}Print or save as PDF</button></div>
        <script>
          (() => {
            const id = ${JSON.stringify(a.id)};
            const confirm = document.getElementById('rec-confirm');
            confirm?.addEventListener('click', async () => {
              confirm.disabled = true;
              const status = document.getElementById('rec-confirm-status');
              status.textContent = 'Confirming…';
              const res = await fetch('/api/agreements/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: confirm.dataset.token }) }).catch(() => null);
              if (res && res.ok) { location.replace('/a/' + id); return; }
              status.textContent = 'This link has expired or was already used. Ask for a new one below.';
            });
            const token = ${JSON.stringify(actRole ? token : '')};
            document.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', async () => {
              const status = document.getElementById('stage-status');
              document.querySelectorAll('[data-stage]').forEach(x => (x.disabled = true));
              status.textContent = 'Saving…';
              const res = await fetch('/api/agreements/stage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, stage: Number(b.dataset.stage) }) }).catch(() => null);
              if (res && res.ok) { location.reload(); return; }
              const body = res ? await res.json().catch(() => ({})) : {};
              status.textContent = body.error === 'expired' ? 'This link has expired. Ask for a new one from the agreement page.' : body.error === 'already-marked' ? 'That stage is already ticked.' : 'That didn’t work. Please try again.';
              document.querySelectorAll('[data-stage]').forEach(x => (x.disabled = false));
            }));
            const stageAsk = document.getElementById('stage-ask');
            stageAsk?.addEventListener('submit', async event => {
              event.preventDefault();
              const status = document.getElementById('stage-ask-status');
              const email = document.getElementById('stage-email').value.trim();
              if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter a valid email address.'; return; }
              const res = await fetch('/api/agreements/stage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, role: document.getElementById('stage-role').value, email }) }).catch(() => null);
              status.textContent = res && res.ok ? 'If that’s the email this side confirmed with, a link is on its way.' : res && res.status === 429 ? 'Too many requests just now. Please try again later.' : 'That didn’t work. Please try again.';
            });
            const ask = document.getElementById('rec-ask');
            ask?.addEventListener('submit', async event => {
              event.preventDefault();
              const status = document.getElementById('rec-ask-status');
              const email = document.getElementById('rec-email').value.trim();
              if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter a valid email address.'; return; }
              const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Please refresh the page and try again.', taken: 'This side is already waiting for another email to confirm. Use that address, or ask the person who made the agreement.', 'same-person': 'That’s the other side’s email. Each side confirms with their own.', 'already-confirmed': 'That side has already confirmed.', 'rate-limited': 'Too many requests just now. Please try again later.' };
              const res = await fetch('/api/agreements/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, role: document.getElementById('rec-role').value, email }) }).catch(() => null);
              const body = res ? await res.json().catch(() => ({})) : {};
              status.textContent = res && res.ok ? 'If that email can confirm for this side, a link is on its way. Check your inbox.' : (ERRORS[body.error] || 'That didn’t work. Please try again.');
            });
          })();
        </script>`
}

// ---------- Company status alerts ----------

export function companyWatchBody(prefill: string) {
  return `
        ${header('Free company alerts', 'Get an email if a company’s status changes', 'Paid a builder a deposit? Rely on a supplier or a client paying you? Enter any UK limited company and we’ll check the Companies House register every day, and email you if it goes into insolvency, is being struck off, is dissolved, falls behind with its accounts, changes its directors or moves its registered office.')}
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <form id="watch-form" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6" novalidate>
            <div><label for="watch-number" class="text-sm text-[#465245]">Company number</label><input id="watch-number" type="text" required maxlength="10" autocomplete="off" placeholder="12345678" value="${escapeHtml(prefill)}" aria-describedby="watch-number-help" class="${field} uppercase"><p id="watch-number-help" class="mt-1.5 text-xs text-[#465245]">It’s on their quote, invoice, website footer or emails. Don’t know it? <a href="/check" class="${link}">Search by name</a>.</p></div>
            <div><label for="watch-email" class="text-sm text-[#465245]">Your email</label><input id="watch-email" type="email" required maxlength="254" autocomplete="email" class="${field}"></div>
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" class="${button}">${icon('bell-ring', 16)}Watch this company</button>
              <p id="watch-status" role="status" class="text-sm text-[#465245]"></p>
            </div>
            <p class="text-xs leading-relaxed text-[#465245]">We send one email to confirm, then only when something changes. Watch up to 10 companies. Every email has a one-click link to stop, which deletes the alert. <a href="/privacy#company-alerts" class="${link}">Privacy</a></p>
          </form>
          <section aria-labelledby="watch-what" class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6">
            <h2 id="watch-what" class="text-lg font-normal tracking-tight">What we watch for</h2>
            <ul class="flex flex-col gap-2 text-[15px] leading-relaxed text-[#263E34]">
              ${['Liquidation, administration or receivership', 'A proposal to strike the company off the register', 'Dissolution or closure', 'An insolvency history being added', 'Accounts becoming overdue, and being filed again', 'Recovering to active again']
                .map(item => `<li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span>${item}</span></li>`)
                .join('')}
            </ul>
            <p class="text-sm leading-relaxed text-[#465245]">Straight from the official Companies House register, checked daily. If they hold a deposit of yours, an early warning gives you time to ask for it back.</p>
          </section>
        </div>
        <script>
          (() => {
            const form = document.getElementById('watch-form');
            const status = document.getElementById('watch-status');
            const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Please refresh the page and try again.', 'not-found': 'We couldn’t find that company number on Companies House. Check it and try again.', 'too-many': 'You’re already watching 10 companies with this email. Stop one from its alert email first.', 'rate-limited': 'Too many requests just now. Please try again later.', 'bad-request': 'Check the company number and email address.' };
            form.addEventListener('submit', async event => {
              event.preventDefault();
              const number = document.getElementById('watch-number').value.trim();
              const email = document.getElementById('watch-email').value.trim();
              if (!/^[A-Za-z0-9]{1,8}$/.test(number)) { status.textContent = 'Enter the company number, up to 8 letters and numbers.'; return; }
              if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter a valid email address.'; return; }
              const button = form.querySelector('button[type=submit]');
              button.disabled = true;
              status.textContent = 'Checking Companies House…';
              try {
                const res = await fetch('/api/company-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number, email }) });
                const body = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Please try again.');
                form.replaceChildren(Object.assign(document.createElement('p'), { className: 'text-[15px] leading-relaxed text-[#263E34]', textContent: 'Nearly there. We’ve emailed ' + email + ' a link to confirm the alert for ' + body.name + '. It works for 7 days.' }));
              } catch (error) { status.textContent = error.message; button.disabled = false; }
            });
          })();
        </script>`
}

// ---------- CIS & reverse-charge VAT calculator ----------

const GOV_CIS = 'https://www.gov.uk/what-is-the-construction-industry-scheme'
const GOV_DRC = 'https://www.gov.uk/guidance/vat-domestic-reverse-charge-for-building-and-construction-services'

export function cisVatBody() {
  const money = (id: string, label: string, help: string, value = '') =>
    `<div><label for="${id}" class="text-sm text-[#465245]">${label}</label><input id="${id}" type="number" inputmode="decimal" min="0" max="10000000" step="0.01" value="${value}" aria-describedby="${id}-help" class="${field} tabular-nums"><p id="${id}-help" class="mt-1.5 text-xs text-[#465245]">${help}</p></div>`
  const row = (label: string, id: string, strong = false) =>
    `<div class="flex items-baseline justify-between gap-4 py-2.5 ${strong ? 'text-[#263E34]' : ''}"><dt class="text-[15px] ${strong ? '' : 'text-[#465245]'}">${label}</dt><dd id="${id}" class="tabular-nums ${strong ? 'text-2xl tracking-tight' : 'text-[15px] text-[#263E34]'}">£0.00</dd></div>`
  return `
        ${header('Free tool for UK trades', 'CIS & reverse-charge VAT calculator', `For subcontractors in the Construction Industry Scheme: what to put on the invoice, how much the contractor deducts, and what actually lands in your account. Based on HMRC’s rules for <a href="${GOV_CIS}" class="${link}" target="_blank" rel="noopener noreferrer">CIS<span class="sr-only"> (opens in a new tab)</span></a> and the <a href="${GOV_DRC}" class="${link}" target="_blank" rel="noopener noreferrer">domestic reverse charge<span class="sr-only"> (opens in a new tab)</span></a>.`)}
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <form id="cis-form" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6" novalidate>
            <div class="grid gap-4 sm:grid-cols-2">
              ${money('cis-labour', 'Labour (£, before VAT)', 'Your time and your workers’ time.', '1000')}
              ${money('cis-materials', 'Materials (£, before VAT)', 'What you bought for the job. CIS isn’t deducted from this.', '0')}
            </div>
            <fieldset class="flex flex-col gap-2">
              <legend class="text-sm text-[#465245]">Your CIS status</legend>
              <label class="flex items-center gap-2 text-[15px]"><input type="radio" name="cis-rate" value="0.2" checked class="h-4 w-4 accent-[#244B3D]">Registered for CIS (20% deducted)</label>
              <label class="flex items-center gap-2 text-[15px]"><input type="radio" name="cis-rate" value="0.3" class="h-4 w-4 accent-[#244B3D]">Not registered (30% deducted)</label>
              <label class="flex items-center gap-2 text-[15px]"><input type="radio" name="cis-rate" value="0" class="h-4 w-4 accent-[#244B3D]">Gross payment status (nothing deducted)</label>
            </fieldset>
            <fieldset class="flex flex-col gap-2">
              <legend class="text-sm text-[#465245]">VAT</legend>
              <label class="flex items-start gap-2 text-[15px]"><input type="radio" name="cis-vat" value="none" class="mt-1 h-4 w-4 accent-[#244B3D]"><span>I’m not VAT registered</span></label>
              <label class="flex items-start gap-2 text-[15px]"><input type="radio" name="cis-vat" value="drc" checked class="mt-1 h-4 w-4 accent-[#244B3D]"><span>Domestic reverse charge applies <span class="block text-sm text-[#465245]">You and the contractor are both VAT registered, the work is under CIS, and they aren’t the end user (they’re passing it on to their client).</span></span></label>
              <label class="flex items-start gap-2 text-[15px]"><input type="radio" name="cis-vat" value="standard" class="mt-1 h-4 w-4 accent-[#244B3D]"><span>Charge VAT as normal (20%) <span class="block text-sm text-[#465245]">For example, the customer is the end user, or isn’t VAT registered.</span></span></label>
            </fieldset>
          </form>
          <section aria-labelledby="cis-result-title" aria-live="polite" class="flex flex-col gap-4 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6">
            <h2 id="cis-result-title" class="text-lg font-normal tracking-tight text-[#FFFFFF]">Your invoice and payment</h2>
            <dl class="flex flex-col divide-y divide-[#EEF1DF]/20 [&_dd]:text-[#FFFFFF] [&_dt]:text-[#EEF1DF]/80">
              ${row('Invoice subtotal', 'cis-subtotal')}
              ${row('VAT you charge', 'cis-vat-charged')}
              ${row('Invoice total', 'cis-invoice-total')}
              ${row('CIS deducted by the contractor', 'cis-deducted')}
              ${row('You’re paid', 'cis-paid', true)}
            </dl>
            <p id="cis-vat-note" class="rounded-xl bg-[#1B3B30] p-3 text-sm leading-relaxed"></p>
            <p id="cis-cis-note" class="text-sm leading-relaxed text-[#EEF1DF]/85"></p>
          </section>
        </div>
        <section aria-labelledby="cis-how" class="grid gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:grid-cols-2 sm:p-6">
          <h2 id="cis-how" class="text-lg font-normal tracking-tight sm:col-span-2">How it works</h2>
          <p class="text-[15px] leading-relaxed text-[#263E34]"><span class="text-[#263E34]">CIS</span> is taken from the labour part of your invoice only, not materials or VAT. It isn’t lost: it’s an advance on your tax and National Insurance, and the contractor must give you a monthly statement of what they deducted. Keep those for your Self Assessment.</p>
          <p class="text-[15px] leading-relaxed text-[#263E34]"><span class="text-[#263E34]">The reverse charge</span> means you don’t add VAT to the invoice; the contractor pays it to HMRC instead. Your invoice must say so. You still report the sale on your VAT return. If you’re unsure whether it applies, ask the contractor to confirm in writing whether they’re the end user.</p>
          <p class="text-sm text-[#465245] sm:col-span-2">A guide based on HMRC’s published rules, not tax advice. For your own situation, check with HMRC or an accountant.</p>
        </section>
        <section aria-labelledby="cis-hobwell" class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 id="cis-hobwell" class="text-lg font-normal tracking-tight">Want jobs straight from local homeowners?</h2>
            <p class="mt-1 max-w-2xl text-[15px] leading-relaxed text-[#263E34]">List your business on Hobwell. No sign-up fee, no monthly fee and no cut of the job: you pay one fixed match fee only when a customer picks your quote, and keep everything else.</p>
          </div>
          <a href="/business" class="${button} shrink-0">See how it works${icon('arrow-right', 16)}</a>
        </section>
        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const gbp = n => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const amount = id => { const n = Number($(id).value); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
            function render() {
              const labour = amount('cis-labour');
              const materials = amount('cis-materials');
              const rate = Number(document.querySelector('input[name=cis-rate]:checked').value);
              const vat = document.querySelector('input[name=cis-vat]:checked').value;
              const subtotal = labour + materials;
              const vatAmount = Math.round(subtotal * 0.2 * 100) / 100;
              const vatCharged = vat === 'standard' ? vatAmount : 0;
              // HMRC: CIS is deducted from the labour element only, never materials or VAT.
              const deducted = Math.round(labour * rate * 100) / 100;
              $('cis-subtotal').textContent = gbp(subtotal);
              $('cis-vat-charged').textContent = gbp(vatCharged);
              $('cis-invoice-total').textContent = gbp(subtotal + vatCharged);
              $('cis-deducted').textContent = deducted ? '−' + gbp(deducted) : gbp(0);
              $('cis-paid').textContent = gbp(subtotal + vatCharged - deducted);
              $('cis-vat-note').textContent = vat === 'drc'
                ? 'Don’t add VAT. Show the VAT that would apply (' + gbp(vatAmount) + ' at 20%) and write on the invoice: “Reverse charge: customer to pay the VAT to HMRC”. The contractor pays it to HMRC, not you.'
                : vat === 'standard' ? 'Add VAT at 20% (' + gbp(vatAmount) + ') as normal and pay it to HMRC on your VAT return.' : 'No VAT on the invoice, because you aren’t VAT registered.';
              $('cis-cis-note').textContent = rate
                ? 'The contractor deducts ' + Math.round(rate * 100) + '% of the labour (' + gbp(labour) + ') and pays it to HMRC for you. It counts towards your tax bill, and if it’s more than you owe, you get the difference back.'
                : 'With gross payment status, nothing is deducted: you pay your tax yourself through Self Assessment.';
            }
            $('cis-form').addEventListener('input', render);
            $('cis-form').addEventListener('change', render);
            render();
          })();
        </script>`
}
