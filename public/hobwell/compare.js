// "Compare 2 or 3 quotes" inside the quote checker (/tools/quote-analyser#compare), on the new design.
// Same behaviour as the retired /quote-compare page (public/hobwell/quote-compare.js, kept for rollback): reads each
// quote (a PDF on the device, or pasted text), runs the wording checks from quote-rules.js here in the browser, and
// asks /api/quote-compare for each company's standing and the fair-price verdict. Nothing is stored.
const $ = id => document.getElementById(id);
const LETTERS = ['A', 'B', 'C'];
// Lower-case only the first letter, and never an acronym (VAT, EV, EICR): whole-title lowerCase gave "vat".
const lowerFirst = t => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const pounds = n => '£' + Math.round(n).toLocaleString('en-GB');
const say = text => { $('cq-status').textContent = text; };
// The verdict wording comes from the server (lib/quote-check.ts); only its colour is chosen here.
const tone = check => check.tone === 'good' || check.tone === 'fair' ? 'is-clear' : check.tone === 'high' && !/^on the high/i.test(check.verdict) ? 'is-serious' : 'is-ask';

document.querySelectorAll('[data-slot]').forEach(slot => {
  const input = slot.querySelector('[data-file]');
  input.addEventListener('change', () => { slot.querySelector('[data-file-label]').textContent = input.files[0] ? 'PDF added: ' + input.files[0].name : 'Add the PDF'; });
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

// The same rules as the single-quote check above, for home work.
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
const linkEl = (href, text, className = 'link') => { const a = el('a', className, text); a.href = href; return a; };
const badge = (toneClass, text) => el('span', 'badge ' + toneClass, text);

function column(q, i) {
  const letter = LETTERS[i];
  const col = el('article', 'card stack gap-2 compare-col');
  col.setAttribute('aria-labelledby', `cq-name-${i}`);
  const name = el('h3', 'h3', q.company?.name || 'Company not found');
  name.id = `cq-name-${i}`;
  col.append(el('p', 'label', `Quote ${letter}`), name);

  const price = el('div', 'stack gap-1 tier-block');
  price.append(el('p', 'compare-price', q.price ? pounds(q.price) : 'No total found'));
  if (q.check) {
    const row = el('p', 'badge-row');
    row.append(badge(tone(q.check), q.check.verdict));
    price.append(row, el('p', 'small', `Typical ${pounds(q.check.low)} to ${pounds(q.check.high)} for ${lowerFirst(q.check.job)}.`));
  } else if (q.price) price.append(el('p', 'small', 'If the job is in the list above, choose it to see if this price is fair.'));
  col.append(price);

  const co = el('div', 'stack gap-1 tier-block');
  co.append(el('h4', 'h4', 'The company'));
  if (q.company) {
    const row = el('p', 'badge-row');
    row.append(badge(q.company.trading && !q.company.warnings.length ? 'is-clear' : 'is-serious', q.company.label));
    co.append(row);
    q.company.warnings.forEach(w => co.append(el('p', 'small', w)));
    co.append(el('p', 'small', q.company.onHobwell ? 'ID and insurance checked on Hobwell.' : 'Not checked on Hobwell yet.'));
    const full = el('p');
    full.append(linkEl(`/check/${encodeURIComponent(q.company.number)}`, `Full company check on ${q.company.name}`));
    co.append(full);
  } else {
    co.append(el('p', 'small', 'No limited company or company number on the quote. It may be a sole trader: ask for their full name, address and proof of insurance.'));
  }
  col.append(co);

  const gaps = el('div', 'stack gap-1 tier-block');
  gaps.append(el('h4', 'h4', q.wording.gaps.length ? `${q.wording.gaps.length} thing${q.wording.gaps.length === 1 ? '' : 's'} to ask about` : 'Nothing obvious missing'));
  const items = [...q.wording.gaps.slice(0, 5).map(r => [r.title, r.tone === 'warn']), ...q.claims.map(c => [`Check: ${c}`, false])].slice(0, 6);
  if (items.length) {
    const list = el('ul', 'compare-list');
    items.forEach(([title, warn]) => {
      const li = el('li', warn ? 'is-warn' : '', title);
      if (warn) li.prepend(el('span', 'sr-only', 'Warning: '));
      list.append(li);
    });
    gaps.append(list);
    const total = q.wording.gaps.length + q.claims.length;
    if (total > items.length) gaps.append(el('p', 'small', `The first ${items.length} of ${total}. Paste this quote into “Check the whole quote” above to see them all.`));
  }
  if (q.wording.good.length) gaps.append(el('p', 'small', `Good: ${q.wording.good.map(r => lowerFirst(r.title)).join('; ')}.`));
  col.append(gaps);

  // The other side of the deal: ask the builder about the gaps, and invite them to get checked.
  const actions = el('div', 'stack gap-2 tier-block');
  const questions = q.wording.gaps.slice(0, 4).map(r => `- ${r.title}`).join('\n');
  const invite = q.company?.onHobwell ? '' : `\n\nIf you’re not on Hobwell yet, you can get your ID and insurance checked there for free, so customers can see it: ${location.origin}/business?utm_source=quote-compare&utm_medium=whatsapp`;
  const message = `Hi, thanks for the quote${q.price ? ` (${pounds(q.price)})` : ''}. Before I decide, could you confirm a few things?${questions ? `\n${questions}` : ''}\nAnd could you send proof of your public liability insurance?${invite}`;
  const wa = linkEl(`https://wa.me/?text=${encodeURIComponent(message)}`, `Ask builder ${letter} on WhatsApp`, 'btn btn-secondary btn-sm');
  wa.target = '_blank'; wa.rel = 'noopener noreferrer';
  wa.append(el('span', 'sr-only', ' (opens WhatsApp)'));
  wa.addEventListener('click', () => window.va?.('event', { name: 'Compare: asked builder', data: { onHobwell: Boolean(q.company?.onHobwell) } }));
  const agree = new URLSearchParams({ business: q.company?.name || '', ...(q.price ? { price: String(q.price) } : {}) });
  const waWrap = el('div'); waWrap.append(wa);
  const agreeWrap = el('p'); agreeWrap.append(linkEl(`/tools/builder-contract?${agree}`, `Going with Quote ${letter}? Write down what you’ve agreed`));
  actions.append(waWrap, agreeWrap);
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
  if (risky.length) parts.push(`Check the company behind ${risky.map(x => `Quote ${LETTERS[x.i]}`).join(' and ')} before you pay anything.`);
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
    if (texts.length < 2) { say('Add at least 2 quotes: a PDF, or the text pasted in.'); return; }
    if (texts.some(t => t.replace(/\s/g, '').length < 40)) { say('One of the quotes has almost no text we can read (it may be a photo or scan). Paste its text instead.'); return; }
    say('Checking the companies and prices…');
    const res = await fetch('/api/quote-compare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quotes: texts, job: $('cq-job').value || undefined }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) { say('Lots of comparisons right now. Try again in an hour.'); return; }
    if (!res.ok) { say('That didn’t work. Try again.'); return; }
    const qs = data.quotes.map((q, i) => ({ ...q, wording: wording(texts[i]) }));
    $('cq-columns').replaceChildren(...qs.map(column));
    $('cq-columns').dataset.count = String(qs.length);
    $('cq-summary').textContent = summary(qs);
    const job = $('cq-job').selectedOptions[0];
    $('cq-brief').href = $('cq-job').value ? `/brief?job=${encodeURIComponent(job.textContent)}&utm_source=quote-compare` : '/brief?utm_source=quote-compare';
    $('cq-result').hidden = false;
    say('');
    $('cq-result-title').focus({ preventScroll: true });
    $('cq-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    window.va?.('event', { name: 'Quotes compared', data: { count: qs.length } });
  } catch {
    say('That didn’t work. Check your connection and try again.');
  } finally {
    button.disabled = false;
  }
});
