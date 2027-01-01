// "Compare quotes" (/quote-compare): reads each quote (a PDF on the device, or pasted text), runs the wording checks
// from quote-rules.js here in the browser, and asks /api/quote-compare for each company's standing and the
// fair-price verdict. Shows them side by side. Nothing is stored.
const $ = id => document.getElementById(id);
const LETTERS = ['A', 'B', 'C'];
// Lower-case only the first letter, and never an acronym (VAT, EV, EICR): whole-title lowerCase gave "vat".
const lowerFirst = t => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const pounds = n => '£' + Math.round(n).toLocaleString('en-GB');
const say = text => { $('cq-status').textContent = text; };
// The verdict wording comes from the server (lib/quote-check.ts); only its colour is chosen here.
const toneClass = check => check.tone === 'good' || check.tone === 'fair' ? 'bg-[#F0F3E9] text-[#244B3D]' : check.tone === 'high' && !/^on the high/i.test(check.verdict) ? 'bg-[#F6E3DF] text-[#7A2E22]' : 'bg-[#FBEFD9] text-[#6B4A12]';

document.querySelectorAll('[data-slot]').forEach(slot => {
  const input = slot.querySelector('[data-file]');
  input.addEventListener('change', () => { slot.querySelector('[data-file-label]').textContent = input.files[0]?.name || 'Add the PDF'; });
});

async function pdfText(file) {
  const lib = await import('/hobwell/vendor/pdf/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = '/hobwell/vendor/pdf/pdf.worker.min.mjs';
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  let text = '';
  for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    text += content.items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('') + '\n';
  }
  return text;
}

// The same rules as /tools/quote-analyser, for home work.
function wording(text) {
  const rules = (window.HOBWELL_QUOTE_RULES || []).filter(r => r.kind === 'any' || r.kind === 'home');
  const hits = rules.filter(r => {
    if (r.onlyIf && !r.onlyIf.some(re => re.test(text))) return false;
    const found = r.find.some(re => re.test(text));
    return r.when === 'missing' ? !found : found;
  });
  return { gaps: hits.filter(r => r.tone !== 'good').sort((a, b) => (a.tone === 'warn' ? 0 : 1) - (b.tone === 'warn' ? 0 : 1)), good: hits.filter(r => r.tone === 'good') };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const linkEl = (href, text, className) => { const a = el('a', className || 'text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4', text); a.href = href; return a; };

function column(q, i) {
  const letter = LETTERS[i];
  const name = q.company?.name || 'Company not found';
  const col = el('article', 'flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5');
  col.setAttribute('aria-label', `Quote ${letter}`);
  const head = el('div', 'flex flex-col gap-1');
  head.append(el('p', 'font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]', `Quote ${letter}`), el('h3', 'text-xl font-normal tracking-tight text-[#1B3B30]', name));
  col.append(head);

  const price = el('div', 'flex flex-col gap-1.5 border-t border-[#EEF0E9] pt-4');
  price.append(el('p', 'text-3xl font-normal tracking-tight text-[#263E34]', q.price ? pounds(q.price) : 'No total found'));
  if (q.check) {
    const row = el('div', 'flex flex-wrap items-center gap-2');
    row.append(el('span', `rounded-full px-2.5 py-0.5 text-xs ${toneClass(q.check)}`, q.check.verdict), el('span', 'text-sm text-[#465245]', `Typical ${pounds(q.check.low)} to ${pounds(q.check.high)}`));
    price.append(row, el('p', 'text-xs text-[#465245]', `For: ${lowerFirst(q.check.job)}`));
  } else if (q.price) price.append(el('p', 'text-sm text-[#465245]', 'Pick the job above to see if this price is fair.'));
  col.append(price);

  const co = el('div', 'flex flex-col gap-1.5 border-t border-[#EEF0E9] pt-4');
  co.append(el('p', 'text-sm text-[#465245]', 'The company'));
  if (q.company) {
    co.append(el('p', `text-[15px] ${q.company.trading && !q.company.warnings.length ? 'text-[#244B3D]' : 'text-[#7A2E22]'}`, q.company.label));
    q.company.warnings.forEach(w => co.append(el('p', 'text-sm text-[#7A2E22]', w)));
    co.append(el('p', 'text-sm text-[#263E34]', q.company.onHobwell ? 'ID and insurance checked on Hobwell' : 'Not checked on Hobwell yet'));
    co.append(linkEl(`/check/${encodeURIComponent(q.company.number)}`, 'See the full company check'));
  } else {
    co.append(el('p', 'text-sm leading-relaxed text-[#263E34]', 'No limited company or company number on the quote. It may be a sole trader: ask for their full name, address and proof of insurance.'));
  }
  col.append(co);

  const gaps = el('div', 'flex flex-col gap-2 border-t border-[#EEF0E9] pt-4');
  gaps.append(el('p', 'text-sm text-[#465245]', q.wording.gaps.length ? `${q.wording.gaps.length} thing${q.wording.gaps.length === 1 ? '' : 's'} to ask about` : 'Nothing obvious missing'));
  const list = el('ul', 'flex flex-col gap-2');
  [...q.wording.gaps.slice(0, 5).map(r => [r, r.tone === 'warn']), ...q.claims.map(c => [{ title: `Check: ${c}` }, false])].slice(0, 6).forEach(([r, warn]) => {
    list.append(el('li', `text-sm leading-snug ${warn ? 'text-[#7A2E22]' : 'text-[#263E34]'}`, r.title));
  });
  gaps.append(list);
  if (q.wording.good.length) gaps.append(el('p', 'text-xs text-[#244B3D]', `Good: ${q.wording.good.map(r => lowerFirst(r.title)).join('; ')}`));
  col.append(gaps);

  // The other side of the deal: ask the builder about the gaps, and invite them to get checked.
  const actions = el('div', 'mt-auto flex flex-col gap-2 border-t border-[#EEF0E9] pt-4');
  const questions = q.wording.gaps.slice(0, 4).map(r => `- ${r.title}`).join('\n');
  const invite = q.company?.onHobwell ? '' : `\n\nIf you’re not on Hobwell yet, you can get your ID and insurance checked there for free, so customers can see it: ${location.origin}/business?utm_source=quote-compare&utm_medium=whatsapp`;
  const message = `Hi, thanks for the quote${q.price ? ` (${pounds(q.price)})` : ''}. Before I decide, could you confirm a few things?${questions ? `\n${questions}` : ''}\nAnd could you send proof of your public liability insurance?${invite}`;
  const wa = linkEl(`https://wa.me/?text=${encodeURIComponent(message)}`, 'Ask them on WhatsApp', 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#244B3D] px-3.5 py-2 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]');
  wa.target = '_blank'; wa.rel = 'noopener noreferrer';
  wa.addEventListener('click', () => window.va?.('event', { name: 'Compare: asked builder', data: { onHobwell: Boolean(q.company?.onHobwell) } }));
  const agree = new URLSearchParams({ business: q.company?.name || '', ...(q.price ? { price: String(q.price) } : {}) });
  actions.append(wa, linkEl(`/tools/builder-contract?${agree}`, 'Going with this one? Write down what you’ve agreed'));
  col.append(actions);
  return col;
}

function summary(qs) {
  const priced = qs.map((q, i) => ({ q, i })).filter(x => x.q.price);
  const parts = [];
  if (priced.length >= 2) {
    const sorted = [...priced].sort((a, b) => a.q.price - b.q.price);
    const lo = sorted[0], hi = sorted[sorted.length - 1];
    parts.push(`Quote ${LETTERS[lo.i]} is the lowest at ${pounds(lo.q.price)}, ${pounds(hi.q.price - lo.q.price)} less than Quote ${LETTERS[hi.i]}.`);
  }
  const fewest = [...qs.map((q, i) => ({ q, i }))].sort((a, b) => a.q.wording.gaps.length - b.q.wording.gaps.length);
  if (fewest.length >= 2 && fewest[0].q.wording.gaps.length < fewest[1].q.wording.gaps.length) parts.push(`Quote ${LETTERS[fewest[0].i]} leaves the least unsaid.`);
  const warned = qs.map((q, i) => ({ q, i, warns: q.wording.gaps.filter(r => r.tone === 'warn') })).filter(x => x.warns.length);
  if (warned.length) parts.push(`Warning signs in ${warned.map(x => `Quote ${LETTERS[x.i]} (${x.warns.map(w => lowerFirst(w.title)).join(', ')})`).join(' and ')}.`);
  const risky = qs.map((q, i) => ({ q, i })).filter(x => x.q.company && (!x.q.company.trading || x.q.company.warnings.length));
  if (risky.length) parts.push(`Check ${risky.map(x => `Quote ${LETTERS[x.i]}`).join(' and ')}’s company before paying anything.`);
  const checked = qs.map((q, i) => ({ q, i })).filter(x => x.q.company?.onHobwell);
  if (checked.length) parts.push(`${checked.map(x => `Quote ${LETTERS[x.i]}`).join(' and ')} ${checked.length === 1 ? 'is' : 'are'} from a business Hobwell has checked.`);
  return parts.join(' ') || 'Here they are side by side.';
}

$('cq-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('cq-submit');
  button.disabled = true;
  try {
    const texts = [];
    for (const slot of document.querySelectorAll('[data-slot]')) {
      const file = slot.querySelector('[data-file]').files[0];
      let text = slot.querySelector('[data-text]').value.trim();
      if (file) {
        say(`Reading ${file.name}…`);
        text = (await pdfText(file).catch(() => '')).trim() || text;
      }
      if (text) texts.push(text);
    }
    if (texts.length < 2) return say('Add at least two quotes: a PDF, or the text pasted in.');
    if (texts.some(t => t.replace(/\s/g, '').length < 40)) return say('One of the quotes has almost no text we can read (it may be a photo or scan). Paste its text instead.');
    say('Checking the companies and prices…');
    const res = await fetch('/api/quote-compare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quotes: texts, job: $('cq-job').value || undefined }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return say('Lots of comparisons just now. Please try again in an hour.');
    if (!res.ok) return say('That didn’t work. Please try again.');
    const qs = data.quotes.map((q, i) => ({ ...q, wording: wording(texts[i]) }));
    $('cq-columns').replaceChildren(...qs.map(column));
    $('cq-columns').className = `mt-6 grid gap-4 ${qs.length === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`;
    $('cq-summary').textContent = summary(qs);
    const job = $('cq-job').selectedOptions[0];
    if ($('cq-job').value) $('cq-brief').href = `/brief?job=${encodeURIComponent(job.textContent)}&utm_source=quote-compare`;
    $('cq-result').hidden = false;
    window.lucide?.createIcons?.();
    say('');
    $('cq-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    window.va?.('event', { name: 'Quotes compared', data: { count: qs.length } });
  } catch {
    say('That didn’t work. Check your connection and try again.');
  } finally {
    button.disabled = false;
  }
});
