import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/quote-analyser: paste a quote, estimate, proposal or engagement letter and get plain-English checks. It
// runs entirely in the browser from public/hobwell/quote-rules.js: the text is never sent anywhere. "Did we miss
// something?" sends only which checks fired and an optional note, so the rules can improve over time.

export function quoteAnalyserBody() {
  return `
        ${header('Free tool · before you sign', 'Quote and contract checker', 'Paste the text of a quote, estimate, web proposal or accountant’s engagement letter. In seconds you’ll see what’s clear, what’s missing and what to ask, with the company checked if its number is there. The text stays in your browser.')}
        <form id="qa-form" class="flex flex-col gap-4" novalidate>
          <label for="qa-text" class="text-sm text-[#5E6A5B]">The quote or contract text</label>
          <textarea id="qa-text" rows="10" maxlength="30000" placeholder="Paste the quote here. Copy it from the email or PDF, or type the main parts: the work, the price, payment terms and any small print." class="w-full rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-4 text-[15px] leading-relaxed outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60"></textarea>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('scan-search', 16)}Check it</button>
            <p class="flex items-center gap-1.5 text-sm text-[#5E6A5B]">${icon('lock', 14, 'text-[#244B3D]')}Checked in your browser. Nothing is uploaded or stored.</p>
          </div>
          <p id="qa-status" role="status" class="text-sm text-[#5E6A5B]"></p>
        </form>

        <section id="qa-result" hidden="" aria-live="polite" aria-labelledby="qa-title" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
          <div class="flex flex-col gap-1">
            <h2 id="qa-title" class="text-xl font-normal tracking-tight"></h2>
            <p id="qa-kind" class="text-sm text-[#5E6A5B]"></p>
          </div>
          <ul id="qa-items" class="flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]"></ul>
          <div id="qa-extras" class="flex flex-col gap-3"></div>
          <div class="flex flex-wrap gap-3">
            <a href="/brief" class="${button}">${icon('users', 16)}Get up to 3 quotes to compare</a>
            <a href="/guides/questions-before-accepting-a-quote" class="${quiet}">Questions before you accept</a>
          </div>
          <details id="qa-feedback" class="rounded-xl bg-[#F0F3E9] p-4 text-sm">
            <summary class="cursor-pointer text-[#244B3D]">Did we miss something, or get something wrong?</summary>
            <form id="qa-feedback-form" class="mt-3 flex flex-col gap-2">
              <label for="qa-note" class="text-[#5E6A5B]">Tell us what to check for. Please don’t include names, addresses or prices.</label>
              <textarea id="qa-note" rows="3" maxlength="500" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2 text-[15px] outline-none focus:border-[#929E73]"></textarea>
              <div class="flex flex-wrap items-center gap-3"><button type="submit" class="${quiet}">Send</button><p id="qa-feedback-status" role="status" class="text-[#5E6A5B]"></p></div>
              <p class="text-xs text-[#5E6A5B]">We receive only your note and which checks appeared, never the quote.</p>
            </form>
          </details>
        </section>

        <aside class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#5E6A5B] sm:p-6">
          <p><span class="text-[#263E34]">What this does, and doesn’t.</span> It reads the wording for the things a clear quote should cover: the price and VAT, what’s included, payment, dates, guarantees, insurance, certificates and your right to cancel. It can tell you something isn’t mentioned, not whether the work or price is good. Not legal advice.</p>
          <p>For the price itself, use the <a href="/quote-check" class="${link}">quote checker</a>. To check the business, <a href="/check" class="${link}">look up the company</a>.</p>
        </aside>

        <script src="/hobwell/quote-rules.js"></script>
        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
            const RULES = window.HOBWELL_QUOTE_RULES || [];
            const KINDS = window.HOBWELL_QUOTE_KINDS || {};
            const TONE = { warn: ['triangle-alert', 'text-[#7B2D22]', 'Worth fixing'], ask: ['circle-help', 'text-[#5C4A2E]', 'Ask about it'], good: ['check', 'text-[#244B3D]', 'Looks good'] };
            const ORDER = { warn: 0, ask: 1, good: 2 };
            let fired = [];
            const kindOf = text => (KINDS.web || []).some(r => r.test(text)) ? 'web' : (KINDS.accounting || []).some(r => r.test(text)) ? 'accounting' : 'home';
            const KIND_LABEL = { home: 'Read as a quote for home or building work.', web: 'Read as a website or software proposal.', accounting: 'Read as an accountant’s quote or engagement letter.' };
            $('qa-form').addEventListener('submit', event => {
              event.preventDefault();
              const text = $('qa-text').value.trim();
              if (text.length < 40) { $('qa-status').textContent = 'Paste a bit more of the quote: at least a few lines.'; $('qa-text').focus(); return; }
              $('qa-status').textContent = '';
              const kind = kindOf(text);
              const results = RULES.filter(rule => {
                if (rule.kind !== 'any' && rule.kind !== kind) return false;
                if (rule.onlyIf && !rule.onlyIf.some(r => r.test(text))) return false;
                const found = rule.find.some(r => r.test(text));
                return rule.when === 'present' ? found : !found;
              });
              // A clear "VAT included" beats "no mention of VAT"; both can't apply, but guard anyway.
              const ids = new Set(results.map(r => r.id));
              const shown = results.filter(r => !(r.id === 'vat-missing' && (ids.has('vat-included') || ids.has('vat-plus'))));
              fired = shown.map(r => r.id);
              shown.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
              const warn = shown.filter(r => r.tone === 'warn').length, ask = shown.filter(r => r.tone === 'ask').length;
              $('qa-title').textContent = warn ? warn + ' thing' + (warn === 1 ? '' : 's') + ' worth fixing before you sign' + (ask ? ', and ' + ask + ' to ask about' : '') : ask ? ask + ' thing' + (ask === 1 ? '' : 's') + ' to ask about before you sign' : 'This quote covers the main points';
              $('qa-kind').textContent = KIND_LABEL[kind];
              $('qa-items').innerHTML = shown.map(r => { const [ic, cls, label] = TONE[r.tone]; return '<li class="flex items-start gap-3 py-3"><i data-lucide="' + ic + '" class="mt-0.5 h-4 w-4 shrink-0 ' + cls + '" aria-hidden="true"></i><span><span class="block text-[15px] text-[#263E34]"><span class="sr-only">' + label + ': </span>' + esc(r.title) + '</span><span class="mt-0.5 block text-sm leading-relaxed text-[#5E6A5B]">' + esc(r.advice) + '</span></span></li>'; }).join('');

              // The company, if its number is in the quote ("Company No. 01234567", "Reg. no. SC123456").
              const extras = [];
              const number = (text.match(/\\b(?:company|registration|registered|reg\\.?)\\s*(?:no\\.?|number|num\\.?)?\\s*[:.]?\\s*((?:SC|NI|OC|SO|NC)?\\d{6,8})\\b/i) || [])[1];
              if (number) {
                const n = number.toUpperCase().replace(/^(\\d{6,7})$/, m => m.padStart(8, '0'));
                extras.push('<p class="flex items-start gap-2 text-[15px] text-[#263E34]"><i data-lucide="building-2" class="mt-0.5 h-4 w-4 shrink-0 text-[#244B3D]" aria-hidden="true"></i><span>Company number ' + esc(n) + ' found. <a href="/check/' + encodeURIComponent(n) + '" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Check the company before you pay a deposit</a>.</span></p>');
              } else if (/\\b(?:ltd|limited)\\b/i.test(text)) {
                extras.push('<p class="flex items-start gap-2 text-[15px] text-[#263E34]"><i data-lucide="building-2" class="mt-0.5 h-4 w-4 shrink-0 text-[#5C4A2E]" aria-hidden="true"></i><span>It mentions a limited company but no company number. Limited companies must show their number on business documents, so ask for it, then <a href="/check" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">check the company</a>.</span></p>');
              }
              // Prices mentioned, largest first, so the visitor can check the total against typical UK prices.
              const prices = [...text.matchAll(/£\\s?([\\d,]+(?:\\.\\d{2})?)/g)].map(m => Number(m[1].replace(/,/g, ''))).filter(n => n > 0).sort((a, b) => b - a);
              if (prices.length) extras.push('<p class="flex items-start gap-2 text-[15px] text-[#263E34]"><i data-lucide="pound-sterling" class="mt-0.5 h-4 w-4 shrink-0 text-[#244B3D]" aria-hidden="true"></i><span>The largest price mentioned is £' + prices[0].toLocaleString('en-GB') + '. <a href="/quote-check" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See if it’s fair for the job</a>.</span></p>');
              $('qa-extras').innerHTML = extras.join('');

              $('qa-feedback').open = false;
              $('qa-feedback-status').textContent = '';
              $('qa-result').hidden = false;
              if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
              $('qa-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
              window.va?.('event', { name: 'Quote analysed', data: { kind, warn, ask } });
            });
            $('qa-feedback-form').addEventListener('submit', async event => {
              event.preventDefault();
              const note = $('qa-note').value.trim().slice(0, 500);
              const status = $('qa-feedback-status');
              status.textContent = 'Sending…';
              try {
                const res = await fetch('/api/quote-analyser/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fired, note }) });
                status.textContent = res.ok ? 'Thank you. It helps us make the checks better.' : 'That didn’t send. Please try again later.';
                if (res.ok) $('qa-note').value = '';
              } catch { status.textContent = 'That didn’t send. Please try again later.'; }
            });
          })();
        </script>`
}
