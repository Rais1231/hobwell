import 'server-only'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// /tools/builder-contract on the new design (runs/2026-12-31-tool-pages.md). Same agreement, checks, payment stages,
// print, copy, logging (/api/agreements) and pre-fill links (?business=&price=&deposit=&scope=). The clauses are the
// same as agreementDocHtml in lib/pages/micro-tools.ts, which the private record page (/a/<id>) still uses.
// Examples moved out of the fields into hints (chapter 7: no placeholders). Old body kept for rollback.

const PRINT_STYLE = `<style>@media print { body * { visibility: hidden !important; } #agreement-doc, #agreement-doc * { visibility: visible !important; } #agreement-doc { position: absolute; inset: 0 auto auto 0; width: 100%; } }</style>`

const input = (id: string, label: string, opts: { type?: string; max?: number; hint?: string; required?: boolean; short?: boolean } = {}) => `
            <div class="field">
              <label for="${id}">${label}</label>
              ${opts.hint ? `<p id="${id}-hint" class="hint">${opts.hint}</p>` : ''}
              <input id="${id}" type="${opts.type ?? 'text'}"${opts.max ? ` maxlength="${opts.max}"` : ''}${opts.required ? ' required' : ''}${opts.type === 'number' ? ' inputmode="decimal" min="0" step="0.01"' : ''}${opts.short ? ' class="input-short"' : ''}${opts.hint ? ` aria-describedby="${id}-hint"` : ''}>
            </div>`

export function agreementPage() {
  const guarantee = [[0, 'None beyond the law'], [3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years'], [60, '5 years'], [120, '10 years']]
    .map(([v, l]) => `<option value="${v}"${v === 12 ? ' selected' : ''}>${l}</option>`).join('')
  const body = `
    ${PRINT_STYLE}
    ${toolHero('Free tool', 'Home work agreement', 'Write down what you’ve agreed for a home job: the work, the price, payment and dates, in plain English both sides can read. Print it, save it as a PDF, or log it on Hobwell so you both have a record you’ve each confirmed.')}
    <section class="section section--short" aria-label="Write the agreement">
      <div class="container grid top">
        <form id="agreement-form" class="span-7 stack gap-3" novalidate>
          ${input('ag-customer', 'Customer’s name', { max: 80, required: true })}
          ${input('ag-business', 'Business name', { max: 100, required: true, hint: 'As it appears on the quote, for example Smith Building Ltd.' })}
          <div class="field">
            <label for="ag-scope">The work</label>
            <p id="ag-scope-hint" class="hint">Be specific: what’s included, and anything that isn’t. For example: replace the bathroom suite, retile walls to the ceiling, new extractor fan; customer supplies tiles.</p>
            <textarea id="ag-scope" rows="5" maxlength="2000" required aria-describedby="ag-scope-hint"></textarea>
          </div>
          ${input('ag-address', 'Address of the work (optional)', { max: 200, hint: 'Printed on your copy only. Never stored if you log the agreement on Hobwell.' })}
          ${input('ag-price', 'Total price (£)', { type: 'number', required: true, short: true })}
          ${input('ag-deposit', 'Deposit (£, optional)', { type: 'number', short: true, hint: 'Keep deposits small, ideally for materials only.' })}
          <label class="check-row"><input id="ag-vat" type="checkbox" checked> <span>The price includes any VAT</span></label>
          <label class="check-row"><input id="ag-materials" type="checkbox" checked> <span>The price includes materials</span></label>
          <fieldset class="stack gap-2 tier-block">
            <legend class="sr-only">Payment stages</legend>
            <label class="check-row"><input id="ag-staged" type="checkbox"> <span>Pay in stages. Split the price into 2 to 5 payments, each paid when that part of the work is done. Once you’ve both confirmed, you each tick them off.</span></label>
            <div id="ag-stages" class="stack gap-2" hidden></div>
            <div id="ag-stages-foot" class="stack gap-1" hidden>
              <div><button type="button" id="ag-stage-add" class="btn btn-secondary btn-sm">Add a stage</button></div>
              <p id="ag-stages-sum" class="hint"></p>
            </div>
          </fieldset>
          <div class="field">
            <label for="ag-terms">Payment terms (optional)</label>
            <p id="ag-terms-hint" class="hint">For example: half when the old bathroom is removed, the rest when it’s finished.</p>
            <textarea id="ag-terms" rows="2" maxlength="600" aria-describedby="ag-terms-hint"></textarea>
          </div>
          ${input('ag-start', 'Start date (optional)', { type: 'date', short: true })}
          ${input('ag-finish', 'Finish by (optional)', { type: 'date', short: true })}
          <div class="field">
            <label for="ag-guarantee">Guarantee on workmanship</label>
            <select id="ag-guarantee">${guarantee}</select>
          </div>
          <p id="ag-problems" class="notice is-ask" role="status" hidden></p>
          <div class="stack gap-1 tier-block">
            <h2 id="ag-before-title" class="h3">Before you sign</h2>
            <p><a class="link link-tap" id="ag-check-link" href="/check">Check the business on Companies House</a></p>
            <p>Paying a deposit? <a class="link" href="/tools/company-watch">Get an email if the company’s record changes</a>.</p>
          </div>
          <div class="stack gap-2 tier-block">
            <div><button type="button" id="ag-print" class="btn btn-main">Print or save as PDF</button></div>
            <p><button type="button" id="ag-copy" class="plain link link-tap">Copy text</button><span class="sr-only" role="status" id="ag-copy-status"></span></p>
          </div>
          <section class="stack gap-2 tier-block" aria-labelledby="ag-log-title">
            <h2 id="ag-log-title" class="h3">Log it on Hobwell (optional)</h2>
            <p>Get a private record link you both confirm from your own inboxes, so neither side can say later that something different was agreed. The record can’t be changed once anyone confirms it.</p>
            <fieldset class="stack gap-1">
              <legend class="field-label">I’m</legend>
              <div class="choice-grid">
                <label class="choice"><input type="radio" name="ag-role" value="customer" checked> <span>The customer</span></label>
                <label class="choice"><input type="radio" name="ag-role" value="business"> <span>The business</span></label>
              </div>
            </fieldset>
            ${input('ag-email', 'Your email', { type: 'email', max: 254 }).replace('type="email"', 'type="email" autocomplete="email"')}
            <div><button type="button" id="ag-log" class="btn btn-secondary">Log and confirm</button></div>
            <p id="ag-status" class="hint" role="status"></p>
          </section>
        </form>
        <div id="ag-preview" class="span-5 agreement-preview" aria-live="polite">
          <article id="agreement-doc" class="agreement-doc stack gap-3" aria-labelledby="doc-title">
            <div class="stack gap-1">
              <h2 id="doc-title" class="h3">Home work agreement</h2>
              <p id="doc-between" class="small">Between the customer (customer) and the business (business)</p>
            </div>
            <ol class="doc-clauses"></ol>
            <p class="small">A plain-English template from Hobwell, not legal advice. For large or unusual jobs, consider having it checked.</p>
          </article>
        </div>
      </div>
    </section>`

  return newToolPage(
    {
      slug: 'builder-contract',
      name: 'Home work agreement',
      title: 'Free builder’s contract template (UK) | Hobwell',
      description: 'Write a plain-English agreement for a home job in 60 seconds: the work, price, deposit, payment and dates. Print it, or log it on Hobwell for both sides to confirm. Free.',
    },
    body,
    `<script>
  (() => {
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const gbp = p => '£' + (p / 100).toLocaleString('en-GB', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });
    const longDate = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null;
    const pence = id => { const n = Number($(id).value); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
    const amount = input => { const n = Number(input.value); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
    // Payment stages: rows of name + amount, starting with a typical three.
    const FIRST = ['Deposit, to book the job', 'Halfway', 'When it’s finished'];
    const stageRow = label => {
      const row = document.createElement('div');
      row.className = 'stage-row';
      row.innerHTML = '<label class="field">Stage name<input data-stage-label maxlength="60"></label><label class="field">Amount (£)<input data-stage-amount type="number" inputmode="decimal" min="0" step="0.01"></label><button type="button" data-stage-remove class="plain link link-tap">Remove<span class="sr-only"> this stage</span></button>';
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
      event.target.closest('.stage-row').remove();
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
        ['The work', esc(b) + ' will carry out the following work for ' + esc(c) + (d.address ? ' at ' + esc(d.address) : '') + ':<span class="doc-quote pre-line">' + esc(d.scope || 'Describe the work on the left.') + '</span>'],
        ['Price', 'The total price is <strong>' + gbp(d.pricePence) + '</strong> ' + (d.includesVat ? 'including any VAT' : 'plus VAT') + ', and ' + (d.materialsIncluded ? 'includes all materials' : 'does not include materials, which the customer will pay for separately') + '. Nothing else will be charged unless agreed under “Changes” below.'],
        ['Payment', d.stages
          ? 'The price is paid in ' + d.stages.length + ' stages. Each stage is paid once the business says it’s ready to be paid and the customer agrees the work for it is done.<span class="doc-quote doc-stages">' + d.stages.map((s, i) => '<span class="doc-stage"><span>' + esc(s.label || 'Stage ' + (i + 1)) + '</span><span>' + gbp(s.pence) + '</span></span>').join('') + '</span>' + (d.paymentTerms ? '<span class="doc-block">' + esc(d.paymentTerms) + '</span>' : '')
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
      $('doc-between').textContent = 'Between ' + (d.customerName || 'the customer') + ' (customer) and ' + (d.businessName || 'the business') + ' (business)';
      doc.querySelector('ol').innerHTML = clauses(d).map(([t, x], i) => '<li><h3 class="h4">' + (i + 1) + '. ' + t + '</h3><p>' + x + '</p></li>').join('');
      if (d.stages) {
        const left = d.pricePence - d.stages.reduce((n, s) => n + s.pence, 0);
        $('ag-stages-sum').textContent = !d.pricePence ? 'Enter the total price first.' : left === 0 ? 'Adds up to the price.' : left > 0 ? gbp(left) + ' still to split' : gbp(-left) + ' more than the price';
        $('ag-stage-add').disabled = d.stages.length >= 5;
      }
      const issues = problems(d);
      const box = $('ag-problems');
      box.hidden = !issues.length;
      box.textContent = issues.length ? 'Fix this before printing: ' + issues.join(' ') : '';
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
      $('ag-copy-status').textContent = 'Agreement copied.';
      setTimeout(() => { $('ag-copy').lastChild.textContent = 'Copy text'; $('ag-copy-status').textContent = ''; }, 1500);
    });
    const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Refresh the page and try again.', 'bad-names': 'Add both the customer’s name and the business name.', 'bad-scope': 'Describe the work in a sentence or more.', 'bad-price': 'Enter the total price.', 'bad-deposit': 'The deposit can’t be more than the price.', 'bad-stages': 'Use 2 to 5 stages, each with a name and at least £1, adding up to the price.', 'bad-dates': 'The finish date is before the start date.', 'bad-email': 'Enter an email address, like name@example.com.', 'rate-limited': 'Too many tries right now. Try again later.' };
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
        if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Try again.');
        const url = location.origin + body.path;
        status.innerHTML = 'Saved. Check ' + esc(email) + ' and confirm. Then send the other side this private link to confirm too: <a href="' + esc(body.path) + '" class="link">' + esc(url) + '</a>';
      } catch (error) { status.textContent = error.message; $('ag-log').disabled = false; }
    });
  })();</script>
    <script>
      (() => {
        const p = new URLSearchParams(location.search);
        // "Check the business" opens the check with the business name already typed in.
        const business = document.getElementById('ag-business'), checkLink = document.getElementById('ag-check-link');
        business.addEventListener('input', () => { const b = business.value.trim(); checkLink.href = b ? '/check?q=' + encodeURIComponent(b) : '/check'; });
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
    </script>`,
  )
}
