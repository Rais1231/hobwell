// "Survey to quotes" (/survey-check): reads the survey PDF on the device with pdf.js, sends only its text to
// /api/survey-check, and shows the work it points to with typical prices. Nothing is stored anywhere.
const $ = id => document.getElementById(id);
const MAX_BYTES = 40 * 1024 * 1024;
const MAX_PAGES = 80;
const URGENCY = {
  urgent: { label: 'Urgent', tone: 'bg-[#FBEFD9] text-[#6B4A12]' },
  soon: { label: 'Soon', tone: 'bg-[#F0F3E9] text-[#244B3D]' },
  check: { label: 'Get it checked', tone: 'bg-[#FAF9F6] text-[#4E5B4C]' },
};
const pounds = n => '£' + Math.round(n).toLocaleString('en-GB');
const say = text => { $('sc-status').textContent = text; };
let result = null;

$('sc-file').addEventListener('change', () => {
  const file = $('sc-file').files[0];
  $('sc-file-label').textContent = file ? file.name : 'Choose your survey PDF';
});

async function pdfText(file) {
  const lib = await import('/hobwell/vendor/pdf/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = '/hobwell/vendor/pdf/pdf.worker.min.mjs';
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const pages = Math.min(doc.numPages, MAX_PAGES);
  let text = '';
  for (let i = 1; i <= pages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    text += content.items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('') + '\n';
    say(`Reading page ${i} of ${pages}…`);
  }
  return text;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function render(data) {
  result = data;
  const priced = data.total.priced;
  $('sc-result-title').textContent = `${data.items.length} thing${data.items.length === 1 ? '' : 's'} your survey says need work`;
  $('sc-total').textContent = priced
    ? `Typical cost for the ${priced} we can price: ${pounds(data.total.low)} to ${pounds(data.total.high)}.${priced < data.items.length ? ` ${data.items.length - priced} more need${data.items.length - priced === 1 ? 's' : ''} a quote or a specialist to say.` : ''}`
    : 'None of these match a job with a typical price, so each needs a quote.';
  const list = $('sc-items');
  list.replaceChildren(
    ...data.items.map(item => {
      const li = el('li', 'flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6');
      const left = el('div', 'flex min-w-0 flex-col gap-1');
      const meta = el('div', 'flex flex-wrap items-center gap-2');
      const u = URGENCY[item.urgency] || URGENCY.check;
      meta.append(el('span', `rounded-full px-2.5 py-0.5 text-xs ${u.tone}`, u.label));
      if (item.where) meta.append(el('span', 'text-sm text-[#4E5B4C]', item.where));
      left.append(meta, el('p', 'text-[16px] leading-snug text-[#263E34]', item.problem));
      if (item.note) left.append(el('p', 'text-sm leading-relaxed text-[#4E5B4C]', item.note));
      const right = el('div', 'flex shrink-0 flex-col gap-2 sm:items-end');
      right.append(el('p', 'text-[15px] text-[#263E34]', item.job ? `${pounds(item.job.low)} to ${pounds(item.job.high)}` : 'Needs a quote'));
      if (item.job) right.append(el('p', 'text-xs text-[#4E5B4C]', `Typical UK price: ${item.job.name.toLowerCase()}`));
      const brief = el('a', 'text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4', 'Get checked quotes');
      const job = `${item.problem}${item.where ? ` (${item.where})` : ''}. From my house survey: ${item.note}`.slice(0, 480);
      brief.href = `/brief?job=${encodeURIComponent(job)}&utm_source=survey-check`;
      right.append(brief);
      li.append(left, right);
      return li;
    }),
  );
  $('sc-result').hidden = false;
  window.lucide?.createIcons?.();
  $('sc-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function agentText() {
  if (!result) return '';
  const lines = result.items.map(i => `- ${i.where ? i.where + ': ' : ''}${i.problem} (${(URGENCY[i.urgency] || URGENCY.check).label.toLowerCase()}). ${i.job ? `Typical cost ${pounds(i.job.low)} to ${pounds(i.job.high)}.` : 'Needs a quote.'}`);
  const total = result.total.priced ? `\nTypical cost of the work we could price: ${pounds(result.total.low)} to ${pounds(result.total.high)}.` : '';
  return `The survey on the property found the following work needed:\n${lines.join('\n')}\n${total}\nPrices are typical UK ranges from Hobwell (hobwell.co.uk/survey-check); I’m getting quotes for the main items. I’d like to discuss the price in light of this.`;
}

$('sc-copy').addEventListener('click', async () => {
  await navigator.clipboard?.writeText(agentText()).catch(() => {});
  $('sc-copy').lastChild.textContent = 'Copied';
  setTimeout(() => { $('sc-copy').lastChild.textContent = 'Copy for your estate agent'; }, 1500);
});
$('sc-print').addEventListener('click', () => window.print());

$('sc-form').addEventListener('submit', async event => {
  event.preventDefault();
  const file = $('sc-file').files[0];
  const pasted = $('sc-text').value.trim();
  if (!file && pasted.length < 400) return say('Choose your survey PDF, or paste a good chunk of its text.');
  if (file && file.size > MAX_BYTES) return say('That file is over 40 MB. Paste the text of the problem sections instead.');
  const button = $('sc-submit');
  button.disabled = true;
  try {
    let text = pasted;
    if (file) {
      say('Opening your survey…');
      text = await pdfText(file).catch(() => '');
      if (text.replace(/\s/g, '').length < 400) return say('We couldn’t read text in that PDF (it may be a scan). Paste the text of the problem sections instead.');
    }
    say('Reading what your survey found. This takes up to a minute…');
    const res = await fetch('/api/survey-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return say('Lots of surveys read just now. Please try again in an hour.');
    if (!res.ok) return say(data.error === 'too-short' ? 'There isn’t enough text to read. Paste more of the survey.' : 'That didn’t work. Please try again.');
    if (!data.isSurvey) return say('That doesn’t look like a house survey, or it didn’t find any work needed.');
    say('');
    render(data);
    window.va?.('event', { name: 'Survey read', data: { items: data.items.length, priced: data.total.priced } });
  } catch {
    say('That didn’t work. Check your connection and try again.');
  } finally {
    button.disabled = false;
  }
});
