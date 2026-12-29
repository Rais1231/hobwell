import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'
import { checkJourney, nextStep } from '@/lib/pages/journey'
import { QUOTE_WHATSAPP } from '@/lib/whatsapp-quote-check'

// /tools/quote-analyser: paste a quote, estimate, proposal or engagement letter and get plain-English checks. It
// runs entirely in the browser from public/hobwell/quote-rules.js: the text is never sent anywhere. "Did we miss
// something?" sends only which checks fired and an optional note, so the rules can improve over time.

export function quoteAnalyserBody() {
  return `
        ${header('Free tool · before you sign', 'Quote and contract checker', 'Paste the text of a quote, estimate, web proposal or accountant’s engagement letter. In seconds you’ll see what’s clear, what’s missing and what to ask, with the company checked if its number is there. The text stays in your browser.')}
        ${checkJourney(1)}
        <form id="qa-form" class="flex flex-col gap-4" novalidate>
          <div id="qa-upload" class="flex scroll-mt-28 flex-col gap-2 rounded-2xl border border-dashed border-[#C9D1BD] bg-[#FAF9F6] p-4">
            <label for="qa-file" class="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-3 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#DDE2D5]">${icon('camera', 16)}Upload a photo or PDF of the quote<input id="qa-file" type="file" accept="image/*,application/pdf" class="sr-only"></label>
            <p class="text-sm text-[#465245]">We read it on your device, so the quote isn’t uploaded anywhere. Clear photos of printed quotes work best.</p>
            <div id="qa-file-progress" hidden="" class="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8D4]"><div class="h-full w-0 rounded-full bg-[#244B3D] transition-[width]"></div></div>
          </div>
          <label for="qa-text" class="text-sm text-[#465245]">Or paste the quote or contract text</label>
          <textarea id="qa-text" rows="10" maxlength="30000" placeholder="Paste the quote here. Copy it from the email or PDF, or type the main parts: the work, the price, payment terms and any small print." class="w-full rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-4 text-[15px] leading-relaxed outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60"></textarea>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('scan-search', 16)}Check it</button>
            <button type="button" id="qa-example" class="${quiet}">${icon('flask-conical', 16)}Try a risky example</button>
            <p class="flex items-center gap-1.5 text-sm text-[#465245]">${icon('lock', 14, 'text-[#244B3D]')}Checked in your browser. Nothing is uploaded or stored.</p>
          </div>
          <p id="qa-example-note" hidden class="text-sm text-[#465245]">This is a made-up quote with some common traps in it, so you can see what the checker catches. Paste your own to check it.</p>
          <p id="qa-status" role="status" class="text-sm text-[#465245]"></p>
        </form>

        <section id="qa-result" hidden="" aria-live="polite" aria-labelledby="qa-title" class="flex flex-col gap-5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
          <div class="flex flex-col gap-1">
            <h2 id="qa-title" class="text-xl font-normal tracking-tight"></h2>
            <p id="qa-kind" class="text-sm text-[#465245]"></p>
          </div>
          <ul id="qa-items" class="flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]"></ul>
          <div id="qa-extras" class="flex flex-col gap-3"></div>
          <div id="qa-reply" hidden="" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-4 sm:p-5">
            <div class="flex flex-col gap-1">
              <h3 class="font-['Manrope'] text-lg font-semibold tracking-tight text-[#263E34]">Ready-to-send reply</h3>
              <p class="text-sm text-[#465245]">Send this to the builder before you agree anything. Change the wording if you like.</p>
            </div>
            <label for="qa-reply-text" class="sr-only">Message to the builder</label>
            <textarea id="qa-reply-text" rows="11" class="w-full resize-y rounded-xl border-2 border-[#C9D2B8] bg-[#FFFFFF] px-4 py-3 text-[15px] leading-relaxed text-[#263E34] outline-none focus:border-[#244B3D]"></textarea>
            <div class="flex flex-wrap items-center gap-3">
              <button id="qa-reply-copy" type="button" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#244B3D] px-5 text-sm font-medium text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${icon('copy', 16)}Copy message</button>
              <a id="qa-reply-whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[#244B3D] bg-[#FFFFFF] px-5 text-sm font-medium text-[#244B3D] transition hover:bg-[#F0F3E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${icon('message-circle', 16)}Send on WhatsApp</a>
              <p id="qa-reply-status" role="status" class="text-sm text-[#465245]"></p>
            </div>
          </div>
          ${nextStep({
            step: 2,
            title: 'Check the price is fair',
            textId: 'qa-next-text',
            text: 'Pick the job and enter the total, and see how it compares with typical UK prices.',
            body: `<div class="flex flex-wrap items-center gap-3">
              <a id="qa-next-price" href="/quote-check" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#FFFFFF] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9D2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#244B3D]">Check the price${icon('arrow-right', 16)}</a>
              <a id="qa-next-company" href="/check" class="text-sm text-[#FFFFFF] underline decoration-[#C9D2B8] underline-offset-4">Then check the company</a>
            </div>`,
          })}
          <div class="flex flex-wrap gap-3">
            <a href="/brief" class="${quiet}">${icon('users', 16)}Get up to 3 quotes to compare</a>
            <a href="/guides/questions-before-accepting-a-quote" class="${quiet}">Questions before you accept</a>
          </div>
          <details id="qa-feedback" class="rounded-xl bg-[#F0F3E9] p-4 text-sm">
            <summary class="cursor-pointer text-[#244B3D]">Did we miss something, or get something wrong?</summary>
            <form id="qa-feedback-form" class="mt-3 flex flex-col gap-2">
              <label for="qa-note" class="text-[#465245]">Tell us what to check for. Please don’t include names, addresses or prices.</label>
              <textarea id="qa-note" rows="3" maxlength="500" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2 text-[15px] outline-none focus:border-[#929E73]"></textarea>
              <div class="flex flex-wrap items-center gap-3"><button type="submit" class="${quiet}">Send</button><p id="qa-feedback-status" role="status" class="text-[#465245]"></p></div>
              <p class="text-xs text-[#465245]">We receive only your note and which checks appeared, never the quote.</p>
            </form>
          </details>
        </section>

        <aside class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#465245] sm:p-6">
          <p><span class="text-[#263E34]">What this does, and doesn’t.</span> It reads the wording for the things a clear quote should cover: the price and VAT, what’s included, payment, dates, guarantees, insurance, certificates and your right to cancel. It can tell you something isn’t mentioned, not whether the work or price is good. Not legal advice.</p>
          <p>For the price itself, use the <a href="/quote-check" class="${link}">quote checker</a>. To check the business, <a href="/check" class="${link}">look up the company</a>.</p>
          <p>Which certificate should come with the work? See <a href="/guides/paperwork-to-keep-for-home-work" class="${link}">what paperwork to keep</a>. Paying by bank transfer? <a href="/guides/check-builder-bank-details-before-paying" class="${link}">Check the bank details first</a>.</p>
          <p>Quote on your phone? Send it, or a photo of it, to Hobwell on WhatsApp at <a href="${QUOTE_WHATSAPP.link}" target="_blank" rel="noopener noreferrer" class="${link}">${QUOTE_WHATSAPP.display}</a> for a company and price check.</p>
          <p>Run a local or community website? <a href="/tools/quote-widget" class="${link}">Add a free quote price checker to it</a>.</p>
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
            // "Try a risky example": a made-up quote with common traps, checked straight away.
            const EXAMPLE = 'Quote for replacing a combi boiler and two radiators.\\nTotal price £4,800.\\n50% deposit required before we start, cash preferred.\\nStart date to be confirmed.\\nAny extra work found will be charged as needed.\\nPrice valid for 7 days.';
            $('qa-example').addEventListener('click', () => {
              $('qa-text').value = EXAMPLE;
              $('qa-text').dataset.example = '1';
              $('qa-example-note').hidden = false;
              $('qa-form').requestSubmit();
              window.va?.('event', { name: 'Quote example tried' });
            });
            // The question each check turns into, for the ready-to-send reply. Plain and polite, from the homeowner.
            const QUESTIONS = {
              'vat-plus': 'What is the total including VAT?',
              'vat-missing': 'Does the price include VAT?',
              'provisional': 'Which parts of the price could change, and by how much? Please agree any extra cost with me in writing first.',
              'validity': 'How long is this price held for?',
              'pay-upfront': 'Could we pay in stages as the work is done, rather than all up front?',
              'deposit-large': 'Could we agree a smaller deposit, linked to materials, with the rest paid in stages?',
              'pay-cash': 'Can I pay by bank transfer or card rather than cash?',
              'schedule-missing': 'Could you set out what I pay and when?',
              'waste-missing': 'Is clearing up and taking away waste included?',
              'dates-missing': 'When can you start, and how long will the work take?',
              'guarantee-missing': 'Is the work guaranteed, and for how long?',
              'insurance-missing': 'Could you send me proof of your public liability insurance?',
              'certificate': 'Who will provide the certificate or Building Regulations sign-off for this work?',
              'deposit-non-refundable': 'When would the deposit be refunded?',
              'limits-liability': 'Could you explain the limits on your responsibility in the terms?',
              'building-regs': 'Does this job need Building Regulations sign-off, and who will arrange it?',
              'cancellation': 'What are my cancellation rights?',
              'web-ownership': 'Will I own the website and its content once it’s paid for?',
              'web-running-costs': 'What will the running costs be after launch?',
              'web-scope': 'Could you list exactly what is and isn’t included?',
              'acct-fee': 'Is the fee fixed, and what would cost extra?',
              'acct-body': 'Which professional body are you a member of?',
              'acct-enquiry': 'What happens, and what would it cost, if HMRC opens an enquiry?',
            };
            const syncReply = () => { $('qa-reply-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent($('qa-reply-text').value); };
            $('qa-reply-text').addEventListener('input', syncReply);
            $('qa-reply-copy').addEventListener('click', async () => {
              const box = $('qa-reply-text');
              try { await navigator.clipboard.writeText(box.value); }
              catch { box.select(); document.execCommand('copy'); }
              $('qa-reply-status').textContent = 'Copied. Paste it into a message to the builder.';
              window.va?.('event', { name: 'Quote reply copied' });
            });
            $('qa-reply-whatsapp').addEventListener('click', () => window.va?.('event', { name: 'Quote reply WhatsApp' }));
            $('qa-text').addEventListener('input', () => {
              delete $('qa-text').dataset.example;
              $('qa-example-note').hidden = true;
            });
            // A quote pasted on the homepage arrives in this tab's sessionStorage (never sent anywhere): fill it in
            // and check it straight away, once the submit handler below is attached.
            setTimeout(() => {
              try {
                const handed = sessionStorage.getItem('hobwell:quote-text');
                if (!handed) return;
                sessionStorage.removeItem('hobwell:quote-text');
                $('qa-text').value = handed.slice(0, 30000);
                $('qa-form').requestSubmit();
              } catch {}
            }, 0);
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
              $('qa-items').innerHTML = shown.map(r => { const [ic, cls, label] = TONE[r.tone]; return '<li class="flex items-start gap-3 py-3"><i data-lucide="' + ic + '" class="mt-0.5 h-4 w-4 shrink-0 ' + cls + '" aria-hidden="true"></i><span><span class="block text-[15px] text-[#263E34]"><span class="sr-only">' + label + ': </span>' + esc(r.title) + '</span><span class="mt-0.5 block text-sm leading-relaxed text-[#465245]">' + esc(r.advice) + '</span></span></li>'; }).join('');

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

              // A ready-to-send reply: one plain question for each thing worth fixing or asking (fixes first, at most six).
              const asks = shown.filter(r => r.tone !== 'good' && QUESTIONS[r.id]).slice(0, 6).map(r => QUESTIONS[r.id]);
              if (asks.length) {
                const price = prices.length ? ' for £' + prices[0].toLocaleString('en-GB') : '';
                $('qa-reply-text').value = 'Hi, thanks for the quote' + price + '. Before I go ahead, could you let me know:\\n\\n' + asks.map((q, i) => (i + 1) + '. ' + q).join('\\n') + '\\n\\nThanks.';
                $('qa-reply-status').textContent = '';
                syncReply();
                $('qa-reply').hidden = false;
              } else {
                $('qa-reply').hidden = true;
              }
              // Next step: carry the largest price and the company number to the quote check, after the # so they
              // never reach a server (the quote check fills its form from it in the browser).
              const co = number ? number.toUpperCase().replace(/^(\\d{6,7})$/, m => m.padStart(8, '0')) : '';
              const carry = new URLSearchParams();
              if (prices.length && prices[0] <= 100000) carry.set('price', String(Math.round(prices[0])));
              if (co) carry.set('company', co);
              $('qa-next-price').href = '/quote-check' + (carry.toString() ? '#' + carry.toString() : '');
              $('qa-next-company').href = co ? '/check/' + encodeURIComponent(co) : '/check';
              $('qa-next-text').textContent = prices.length
                ? 'We’ll bring the £' + prices[0].toLocaleString('en-GB') + ' total across' + (co ? ' with the company number' : '') + ', so you only need to pick the job.'
                : 'Pick the job and enter the total, and see how it compares with typical UK prices.';

              $('qa-feedback').open = false;
              $('qa-feedback-status').textContent = '';
              $('qa-result').hidden = false;
              // The made-up example doesn't count as checking your own quote.
              if (!$('qa-text').dataset.example) (window.hbJourney = window.hbJourney || []).push(1);
              if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
              $('qa-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
              window.va?.('event', { name: 'Quote analysed', data: { kind, warn, ask } });
            });
            // Reading a photo or PDF, all on the device. pdf.js and Tesseract load only when first needed.
            const progress = $('qa-file-progress');
            const setProgress = (fraction, text) => {
              progress.hidden = fraction === null;
              progress.firstElementChild.style.width = Math.round((fraction || 0) * 100) + '%';
              if (text !== undefined) $('qa-status').textContent = text;
            };
            let pdfLib = null, ocrWorker = null;
            const loadPdf = async () => {
              if (!pdfLib) {
                pdfLib = await import('/hobwell/vendor/pdf/pdf.min.mjs');
                pdfLib.GlobalWorkerOptions.workerSrc = '/hobwell/vendor/pdf/pdf.worker.min.mjs';
              }
              return pdfLib;
            };
            const loadOcr = async onProgress => {
              if (!window.Tesseract) await new Promise((resolve, reject) => { const s = Object.assign(document.createElement('script'), { src: '/hobwell/vendor/ocr/tesseract.min.js', onload: resolve, onerror: reject }); document.head.appendChild(s); });
              if (!ocrWorker) ocrWorker = await window.Tesseract.createWorker('eng', 1, { workerPath: '/hobwell/vendor/ocr/worker.min.js', corePath: '/hobwell/vendor/ocr/', langPath: '/hobwell/vendor/ocr', workerBlobURL: false, gzip: true, logger: m => m.status === 'recognizing text' && onProgress(m.progress) });
              return ocrWorker;
            };
            // Phone photos are huge; about 2000px on the long side reads just as well, much faster.
            const toCanvas = source => {
              const w = source.width, h = source.height, scale = Math.min(1, 2000 / Math.max(w, h));
              const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) });
              canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
              return canvas;
            };
            const ocrCanvases = async canvases => {
              setProgress(0.02, 'Getting the reader ready (first time only)…');
              let done = 0;
              const worker = await loadOcr(p => setProgress((done + p) / canvases.length, 'Reading the text…'));
              let text = '';
              for (const canvas of canvases) { const { data } = await worker.recognize(canvas); text += data.text + '\\n'; done++; }
              return text;
            };
            const readPdf = async file => {
              setProgress(0.05, 'Opening the PDF…');
              const lib = await loadPdf();
              const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
              const pages = Math.min(doc.numPages, 10);
              let text = '';
              for (let i = 1; i <= pages; i++) {
                const content = await (await doc.getPage(i)).getTextContent();
                text += content.items.map(item => item.str + (item.hasEOL ? '\\n' : ' ')).join('') + '\\n';
                setProgress(i / pages, 'Reading the PDF…');
              }
              if (text.replace(/\\s/g, '').length >= 40) return text;
              // A scanned PDF: no text inside, so read the first pages as images.
              const canvases = [];
              for (let i = 1; i <= Math.min(doc.numPages, 3); i++) {
                const page = await doc.getPage(i);
                const viewport = page.getViewport({ scale: 2 });
                const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height });
                await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
                canvases.push(toCanvas(canvas));
              }
              return ocrCanvases(canvases);
            };
            const readImage = async file => {
              const bitmap = await createImageBitmap(file);
              const canvas = toCanvas(bitmap);
              bitmap.close?.();
              return ocrCanvases([canvas]);
            };
            $('qa-file').addEventListener('change', async () => {
              const file = $('qa-file').files[0];
              if (!file) return;
              if (file.size > 25 * 1024 * 1024) { setProgress(null, 'That file is over 25 MB. Try a smaller photo or PDF.'); return; }
              const isPdf = file.type === 'application/pdf' || /\\.pdf$/i.test(file.name);
              try {
                const text = (isPdf ? await readPdf(file) : await readImage(file)).replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim();
                setProgress(null, '');
                if (text.length < 40) { $('qa-status').textContent = 'We couldn’t read much text from that. Try a sharper photo in good light, or paste the text instead.'; return; }
                $('qa-text').value = text.slice(0, 30000);
                window.va?.('event', { name: 'Quote file read', data: { type: isPdf ? 'pdf' : 'photo' } });
                $('qa-form').requestSubmit();
                $('qa-status').textContent = 'We read the text into the box above. If anything was misread, correct it and press Check it again.';
              } catch {
                setProgress(null, 'We couldn’t read that file. Try a photo, a PDF, or paste the text instead.');
              } finally {
                $('qa-file').value = '';
              }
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
