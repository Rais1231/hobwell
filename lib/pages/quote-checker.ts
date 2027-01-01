import 'server-only'
import { escapeHtml, safeJson } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import { MIN_PEOPLE, type RealPrices } from '@/lib/price-index'
import { type QuoteCheck, type QuoteJob, resultQuery } from '@/lib/quote-check'
import { QUOTE_INBOX } from '@/lib/quote-inbox'
import { QUOTE_WHATSAPP } from '@/lib/whatsapp-quote-check'

// The quote checker on the new design, at /tools/quote-analyser. Two checks on one page (site map: one page for
// "is this quote fair"):
//   1. Paste or upload the quote: what's missing or risky, all in the browser (public/hobwell/quote-checker.js).
//   2. Is the price fair: job + price against typical UK prices (lib/quote-check.ts, public/hobwell/quote-jobs.js),
//      built on the server so it works without JavaScript and every result has its own link and share card.
// The price check carries over every feature of the old /quote-check page (lib/pages/quote-check.ts, kept for
// rollback): London and out-of-hours adjustments, postcode district, company check by number (signed facts, never
// the name or number), real prices from the Hobwell Price Index, ask-about-the-price and ask-to-get-checked messages,
// share card and link, "add my price", the confidence question on big jobs, forwarding by email or WhatsApp.
// Built from chapter 28 (Y-017 to Y-024), chapter 15 (E-051 to E-056, E-075, E-098), chapter 22 (D-059) and
// chapter 29. Record: docs/design-rulebook/runs/2026-12-31-price-check-rebuild.md.

const e = escapeHtml
const PATH = '/tools/quote-analyser'
const ORIGIN = 'https://hobwell.co.uk'
const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
// "Boiler service" → "boiler service" in a sentence, but "EV charger…" keeps its capitals.
const lowerFirst = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))
const ext = (href: string, label: string) => `<a class="link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(label)}<span class="sr-only"> (opens in a new tab)</span></a>`

/** Same three colours as the company check: green fine, amber ask, red serious. */
function toneOf(c: QuoteCheck): 'is-clear' | 'is-ask' | 'is-serious' {
  if (c.tone === 'good' || c.tone === 'fair') return 'is-clear'
  if (c.tone === 'high' && c.price > c.high * 1.3) return 'is-serious'
  return 'is-ask'
}

/** prefillPrice: a price from the link with no job (the "Check the price" email), filled in for the visitor to pick the job. */
export type PriceCheckOptions = { check: QuoteCheck | null; jobs: QuoteJob[]; realPrices: RealPrices | null; example: boolean; companyNotFound: boolean; inboxReady: boolean; prefillPrice: number | null }

// ---- The price form ----

function priceForm(jobs: QuoteJob[], c: QuoteCheck | null, prefill: number | null) {
  const options = jobs.map(j => `<option value="${e(j.slug)}"${c?.job.slug === j.slug ? ' selected' : ''}>${e(j.name)}</option>`).join('')
  return `
    <section id="price-check" class="section section--short${c ? '' : ' tint'}" aria-labelledby="price-title">
      <div class="container grid">
        <form class="span-8 card stack gap-3" action="${PATH}#price-result" method="get" novalidate>
          <h2 id="price-title" class="h2">${c ? 'Check another price' : 'Is my quote a fair price?'}</h2>
          <p>Pick the job and enter the price. You’ll see the typical UK range for it, and what to ask if yours is high or low.</p>
          <div class="field">
            <label for="pc-job">The job</label>
            <p class="hint" id="pc-job-hint">Typical prices for ${jobs.length} common repairs and installs. Bigger jobs like kitchens, bathrooms or extensions vary too much: <a class="link" href="#compare">compare 2 or 3 quotes instead</a>.</p>
            <p class="error" id="pc-job-error" role="alert">Error: choose the job from the list</p>
            <select id="pc-job" name="job" aria-describedby="pc-job-hint pc-job-error"><option value=""${c ? '' : ' selected'}>Choose the job</option>${options}</select>
          </div>
          <div class="field">
            <label for="pc-price">The price they quoted, in pounds</label>
            <p class="error" id="pc-price-error" role="alert">Error: enter the price, between £1 and £100,000</p>
            <input id="pc-price" class="input-short" name="price" type="text" inputmode="numeric" pattern="[0-9£,. ]*" maxlength="9" autocomplete="off" value="${c ? c.price : prefill ?? ''}" aria-describedby="pc-price-error">
          </div>
          <fieldset class="stack gap-1">
            <legend class="sr-only">Anything that changes the price</legend>
            <label class="check-row"><input type="checkbox" name="london" value="1"${c?.london ? ' checked' : ''}>I’m in or near London</label>
            <label class="check-row"><input type="checkbox" name="urgent" value="1"${c?.urgent ? ' checked' : ''}>It’s an emergency, evening or weekend visit</label>
          </fieldset>
          <details class="qa-item"${c?.area || c?.company ? ' open' : ''}>
            <summary>Add your area or their company number (optional)</summary>
            <div class="stack gap-3">
              <div class="field">
                <label for="pc-area">Your postcode district</label>
                <p class="hint" id="pc-area-hint">The first part only, like HP13. It shows on your share card.</p>
                <input id="pc-area" class="input-short" name="area" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" value="${e(c?.area ?? '')}" aria-describedby="pc-area-hint">
              </div>
              <div class="field">
                <label for="pc-company">Their company number</label>
                <p class="hint" id="pc-company-hint">8 characters, from the quote or invoice. We check it on Companies House. Your result shows the facts, never the name or number.</p>
                <input id="pc-company" class="input-short" name="company" type="text" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="pc-company-hint">
              </div>
            </div>
          </details>
          <div class="qc-actions"><button class="btn btn-main" type="submit">Check the price</button></div>
          <p class="small">Nothing is saved unless you choose to add your price afterwards. Not sure what a result looks like? <a class="link" href="${PATH}?job=boiler-service&amp;price=200&amp;example=1#price-result">Try an overpriced example</a></p>
        </form>
      </div>
    </section>
    <script>
      (() => {
        const form = document.querySelector('#price-check form');
        const price = document.getElementById('pc-price');
        const job = document.getElementById('pc-job');
        // Errors belong to their own field, so each shows only its message (chapter 35, CJ-058).
        const mark = (el, bad) => { el.closest('.field').classList.toggle('has-error', bad); if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
        price.addEventListener('input', () => mark(price, false));
        job.addEventListener('change', () => mark(job, false));
        form.addEventListener('submit', event => {
          const value = Number(price.value.replace(/[£,\\s]/g, ''));
          const priceOk = value >= 1 && value <= 100000;
          mark(job, !job.value);
          mark(price, !priceOk);
          if (job.value && priceOk) { price.value = String(Math.round(value)); return; }
          event.preventDefault();
          (!job.value ? job : price).focus();
        });
        // Arrived with the price or company number after the # (from the quote reader above, or a WhatsApp link):
        // they never reach a server. Fill the form, and leave the job for the visitor to pick.
        const fill = () => {
          const carry = new URLSearchParams(location.hash.slice(1));
          const p = Number(carry.get('price'));
          const co = (carry.get('company') || '').toUpperCase();
          const okPrice = p > 0 && p <= 100000;
          const okCo = /^[A-Z0-9]{8}$/.test(co);
          if (!okPrice && !okCo) return;
          if (okPrice) price.value = String(Math.round(p));
          if (okCo) { document.getElementById('pc-company').value = co; document.getElementById('pc-company').closest('details').open = true; }
          history.replaceState(null, '', location.pathname + location.search);
          document.getElementById('price-check').scrollIntoView();
          document.getElementById('pc-job').focus();
        };
        window.hbFillPriceCheck = fill;
        if (document.prerendering) document.addEventListener('prerenderingchange', fill, { once: true });
        else fill();
      })();
    </script>`
}

// ---- The price result ----

function messageButtons(message: string, kind: 'ask' | 'price') {
  const what = kind === 'price' ? 'your question about the price' : 'your request to get checked'
  return `
            <div class="qc-actions">
              <a class="btn btn-secondary" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer" data-${kind}="whatsapp">Send on WhatsApp<span class="sr-only">: ${what} (opens WhatsApp)</span></a>
            </div>
            <details class="qa-item"><summary>Other ways to send it<span class="sr-only">: ${what}</span></summary>
              <div class="stack gap-1">
                <p>${e(message)}</p>
                <ul class="link-list inline-links">
                  <li><a class="link" href="sms:?&amp;body=${encodeURIComponent(message)}" data-${kind}="text">Send as a text<span class="sr-only">: ${what}</span></a></li>
                  <li><a class="link" href="mailto:?subject=${encodeURIComponent('About your quote')}&amp;body=${encodeURIComponent(message)}" data-${kind}="email">Send by email<span class="sr-only">: ${what}</span></a></li>
                  <li><button type="button" class="plain link" data-copy="${e(message)}" data-${kind}="copy">Copy the message<span class="sr-only">: ${what}</span></button></li>
                </ul>
              </div>
            </details>`
}

function priceResult(c: QuoteCheck, o: PriceCheckOptions) {
  const query = resultQuery(c)
  const url = `${ORIGIN}${PATH}?${query}`
  const image = `${ORIGIN}/quote-check/og?${query}`
  const tone = toneOf(c)
  const conditions = [c.london ? 'London prices' : null, c.urgent ? 'emergency or out-of-hours visit' : null].filter(Boolean).join(' and ')
  const real = o.realPrices && !c.london && !c.urgent ? o.realPrices : null
  const shareText = `Quote check${c.area ? ` (${c.area})` : ''}: ${money(c.price)} for "${c.job.name}" against a typical UK range of ${money(c.low)} to ${money(c.high)}${c.gap ? ` (${c.gap})` : ''}.${c.company ? ` Company: ${c.company.label}.` : ''} Am I right to push back? Check yours free:`

  const rows = [
    ['Their price', money(c.price), ''],
    [`Typical UK range${conditions ? `, with ${conditions}` : ''}`, `${money(c.low)} to ${money(c.high)}`, ''],
    ...(c.gap ? [['How far out', c.gap.charAt(0).toUpperCase() + c.gap.slice(1), tone]] : []),
    ...(real ? [['Real quotes added on Hobwell', `Most between ${money(real.middleLow)} and ${money(real.middleHigh)}, from ${real.people} homeowners this year`, '']] : []),
    ...(c.company ? [['The company', c.company.label, c.company.active ? '' : 'is-serious']] : []),
    ...(c.area ? [['Your area', c.area, '']] : []),
  ].map(([k, v, cls]) => `<div><dt>${e(k)}</dt><dd${cls ? ` class="${cls}"` : ''}>${e(v)}</dd></div>`).join('')

  const priceMessage = `Hi, thanks for your quote of ${money(c.price)}. Similar jobs usually cost ${money(c.low)} to ${money(c.high)} in the UK. Could you tell me what’s included that takes it above that, or whether there’s any room on the price?`
  const askLink = 'https://hobwell.co.uk/business?quoted=1&utm_source=homeowner&utm_medium=message&utm_campaign=quote_check_ask'
  const askMessage = `Hi, thanks for the quote. I’m ready to go ahead: once you’ve confirmed your insurance and company details on Hobwell (free, a few minutes), I’ll send the deposit over: ${askLink}`

  const priceAsk = c.price > c.high
    ? `
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Ask them about the price</h3>
            <p>A polite question often gets you a breakdown or a better price. There may be a good reason it costs more, so ask before you decide.</p>
            ${messageButtons(priceMessage, 'price')}
          </div>`
    : ''
  const nextCard = c.company?.checked
    ? `
          <div class="stack gap-3 tier-block">
            <h3 class="h3">This company is checked on Hobwell</h3>
            <p>Before you pay, ask them for their Hobwell record link. It shows their ID and insurance checks, and lets you check the bank details on the quote are really theirs. Keep the deposit small.</p>
          </div>`
    : `
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Ask them to get checked before you pay</h3>
            <p>Send one message from your own phone or email. Once they add their ID and insurance and Hobwell checks them, you’ll see it on their company page. Hobwell doesn’t contact them, and it’s free for them.</p>
            ${messageButtons(askMessage, 'ask')}
          </div>`

  const keep = o.example
    ? ''
    : `
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Share or keep this result</h3>
            <p>The card shows the job, the price and the range${c.area ? ', your area' : ''}${c.company ? ' and the company’s status' : ''}. It never names the business that quoted.</p>
            <img src="${e(image)}" alt="Share card: ${e(c.headline)}, typical UK range ${money(c.low)} to ${money(c.high)}." width="1200" height="630" loading="lazy" class="share-card-img">
            <div class="qc-actions">
              <button type="button" class="btn btn-secondary" id="pc-share-image">Share the card</button>
            </div>
            <ul class="link-list inline-links">
              <li><a class="link" href="https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}" target="_blank" rel="noopener noreferrer">Send the link on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a></li>
              <li><button type="button" class="plain link" data-copy="${e(url)}">Copy the link</button></li>
              <li><button type="button" class="plain link" id="pc-share" hidden>More ways to share</button></li>
            </ul>
            <p id="pc-share-status" class="hint" role="status"></p>
          </div>
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Help other homeowners</h3>
            <p>Is this a real quote you were given? Add it to the Hobwell Price Index. We save only the job${c.area ? ', the price and your district' : ' and the price'}, never your name or the business. </p>
            <p>Once ${MIN_PEOPLE} people have added prices for a job, everyone sees what it really costs. <a class="link" href="/privacy#price-index">How we use it</a></p>
            <div class="qc-actions"><button type="button" class="btn btn-secondary" id="pc-index-add">Add my price anonymously</button></div>
            <p id="pc-index-status" class="hint" role="status"></p>
          </div>`

  const confidence = c.price >= 2500
    ? `
          <div class="stack gap-3 tier-block">
            <h3 class="h3">What would make you more confident about this job?</h3>
            <p>We’re looking at 2 kinds of protection, both through regulated partners. <strong>We don’t offer either yet.</strong> Which would you use for a job like this?</p>
            <dl class="rows">
              <div><dt>Deposit protection</dt><dd>Your deposit is held safely until each stage of the work is done.</dd></div>
              <div><dt>An insurance-backed guarantee</dt><dd>If the business stops trading, an insurer honours its guarantee on the work.</dd></div>
            </dl>
            <div class="qc-actions" id="pc-deposit">
              <button type="button" class="btn btn-secondary" data-deposit="protection">Deposit protection</button>
              <button type="button" class="btn btn-secondary" data-deposit="guarantee">Insurance-backed guarantee</button>
              <button type="button" class="btn btn-secondary" data-deposit="neither">Neither of these</button>
            </div>
            <p id="pc-deposit-status" class="hint" role="status"></p>
          </div>`
    : ''

  return `
    <section id="price-result" class="section section--short dark" aria-labelledby="pc-headline">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          ${o.example ? '<p class="notice is-ask">A made-up example of a high quote. Enter your own job and price below to check yours.</p>' : ''}
          ${o.companyNotFound ? '<p class="notice is-ask" role="status">We couldn’t find that company number on Companies House, so this result leaves the company out. Check the number on the quote, or ask them for it.</p>' : ''}
          <div class="answer-card">
            <p><span class="badge ${tone}">${e(c.verdict.replace(': ask why', ''))}</span></p>
            <h2 id="pc-headline" class="h2" tabindex="-1">${e(c.headline)}</h2>
            <p class="small">${e(c.job.name)}</p>
            <dl class="rows">${rows}</dl>
            <p>${e(c.detail)}</p>
            <ul class="link-list"><li><a class="link" href="/cost/${encodeURIComponent(c.job.slug)}">What’s included, what pushes the price up, and the paperwork to expect</a></li></ul>
            <p class="small">${c.job.source ? `Range from ${ext(c.job.source, 'MyJobQuote’s 2026 UK cost guide')}, supply and fit including labour.` : 'Range from published UK trade price guides, for a single visit with standard parts.'} Prices in your area can differ.</p>
          </div>
        </div>
      </div>
    </section>
    <section class="section section--short" aria-labelledby="pc-next-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="pc-next-title" class="h2">What to do next</h2>
          ${priceAsk}
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Questions to ask before you agree</h3>
            <ul class="ticks">${c.questions.map(q => `<li>${e(q)}</li>`).join('')}</ul>
          </div>
          ${nextCard}
          <div class="stack gap-3 tier-block">
            <h3 class="h3">Check the company before you pay</h3>
            <p>How long it’s traded, whether its accounts are up to date, and any warning signs, from the official register.</p>
            <form action="/check" method="get" role="search" aria-label="Check a company">
              <div class="field">
                <label for="pc-next-q">Their company name or number</label>
                <div class="search"><input id="pc-next-q" name="q" type="search" enterkeyhint="search" maxlength="160" autocomplete="off" spellcheck="false"><button class="btn btn-main" type="submit">Check this builder</button></div>
              </div>
            </form>
          </div>
          ${keep}
          ${confidence}
          <p>Want something to compare it with? <a class="link" href="/brief">Get up to 3 quotes from checked local trades</a>, free.</p>
        </div>
      </div>
    </section>
    <script id="pc-data" type="application/json">${safeJson({ url, text: shareText, image, job: c.job.slug, price: c.price, area: c.area, london: c.london, urgent: c.urgent })}</script>
    <script>
      (() => {
        const data = JSON.parse(document.getElementById('pc-data').textContent);
        const track = (name, extra) => window.va?.('event', { name, data: extra });
        ${o.example ? '' : `(window.hbJourney = window.hbJourney || []).push(2${c.company?.checked ? ', 4' : ''});
        track('Quote check run', { where: 'quote-analyser' });`}
        if (location.hash === '#price-result') document.getElementById('pc-headline').focus();
        document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
          await navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
          const was = b.textContent;
          b.textContent = 'Copied';
          setTimeout(() => { b.textContent = was; }, 1500);
          if (b.dataset.ask) track('Quote check ask sent', { how: 'copy' });
          if (b.dataset.price) track('Quote check price ask', { how: 'copy' });
        }));
        document.querySelectorAll('a[data-ask]').forEach(a => a.addEventListener('click', () => track('Quote check ask sent', { how: a.dataset.ask })));
        document.querySelectorAll('a[data-price]').forEach(a => a.addEventListener('click', () => track('Quote check price ask', { how: a.dataset.price })));
        // Opt-in only: nothing is sent unless the visitor presses the button (lib/price-index.ts).
        const add = document.getElementById('pc-index-add');
        const addStatus = document.getElementById('pc-index-status');
        add?.addEventListener('click', async () => {
          add.disabled = true;
          addStatus.textContent = 'Adding…';
          try {
            const res = await fetch('/api/price-index', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job: data.job, price: data.price, area: data.area, london: data.london, urgent: data.urgent }) });
            const out = await res.json().catch(() => ({}));
            if (res.ok) { addStatus.textContent = 'Thank you. Your price is added, anonymously.'; add.hidden = true; return; }
            addStatus.textContent = out.error === 'unusual' ? 'That price is far from the usual range, so we haven’t added it. If it’s right, it’s worth getting a second quote.' : out.error === 'rate-limited' ? 'You’ve added a few today. Thank you.' : 'That didn’t work. Please try again.';
          } catch { addStatus.textContent = 'That didn’t work. Please try again.'; }
          add.disabled = false;
        });
        document.querySelectorAll('[data-deposit]').forEach(b => b.addEventListener('click', async () => {
          document.querySelectorAll('[data-deposit]').forEach(x => (x.disabled = true));
          await fetch('/api/deposit-interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: b.dataset.deposit }) }).catch(() => {});
          document.getElementById('pc-deposit-status').textContent = 'Thank you. That helps us decide.';
        }));
        const more = document.getElementById('pc-share');
        if (navigator.share && more) {
          more.hidden = false;
          more.addEventListener('click', () => navigator.share({ title: 'Quote check', text: data.text, url: data.url }).catch(() => {}));
        }
        // The card itself: on phones it goes straight into WhatsApp or Facebook as a picture; elsewhere it's saved
        // as a picture and the link is copied, ready to paste with it.
        const shareImage = document.getElementById('pc-share-image');
        const status = document.getElementById('pc-share-status');
        shareImage?.addEventListener('click', async () => {
          shareImage.disabled = true;
          status.textContent = 'Making your card…';
          try {
            const blob = await (await fetch(data.image)).blob();
            const file = new File([blob], 'hobwell-quote-check.png', { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: 'Quote check', text: data.text + ' ' + data.url });
              status.textContent = '';
            } else {
              const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'hobwell-quote-check.png' });
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              await navigator.clipboard?.writeText(data.url).catch(() => {});
              status.textContent = 'Card saved as a picture, and the link copied to paste with it.';
            }
          } catch (error) {
            status.textContent = error && error.name === 'AbortError' ? '' : 'That didn’t work. Use Copy the link instead.';
          } finally {
            shareImage.disabled = false;
          }
        });
      })();
    </script>`
}

// ---- Compare 2 or 3 quotes (the retired /quote-compare page, brought back here 1 Jan 2027) ----
// Script: public/hobwell/compare.js. Server: /api/quote-compare (lib/quote-compare.ts). Nothing is stored.

function compareSection(jobs: QuoteJob[]) {
  const options = jobs.map(j => `<option value="${e(j.slug)}">${e(j.name)}</option>`).join('')
  const slot = (n: number, letter: string) => `
            <fieldset class="stack gap-3 tier-block" data-slot="${n}">
              <legend class="h3">Quote ${letter}${n === 2 ? ' (optional)' : ''}</legend>
              <div><label class="btn btn-secondary btn-sm"><span data-file-label>Add the PDF</span><input type="file" accept="application/pdf,.pdf" class="sr-only" data-file></label></div>
              <div class="field">
                <label for="cq-text-${n}">Or paste quote ${letter}</label>
                <textarea id="cq-text-${n}" rows="5" maxlength="30000" data-text></textarea>
              </div>
            </fieldset>`
  return `
    <section id="compare" class="section section--short" aria-labelledby="compare-title">
      <div class="container grid">
        <form id="cq-form" class="span-12 card stack gap-3" novalidate>
          <h2 id="compare-title" class="h2">Got 2 or 3 quotes? Compare them</h2>
          <p>Add the quotes for the same job. You’ll see them side by side: whether each price is fair, what each one leaves out, and how each company stands on the official register.</p>
          <div class="field">
            <label for="cq-job">The job (optional)</label>
            <p id="cq-job-hint" class="hint">Choose it for a fairer price check. Otherwise we work it out from the quotes.</p>
            <select id="cq-job" class="input-medium" aria-describedby="cq-job-hint"><option value="">Work it out from the quotes</option>${options}</select>
          </div>
          <div class="compare-slots">${slot(0, 'A')}${slot(1, 'B')}${slot(2, 'C')}</div>
          <p class="small">PDFs are read on your device. Only the text is sent, to check the companies and prices, and nothing is kept.</p>
          <div><button id="cq-submit" type="submit" class="btn btn-main">Compare the quotes</button></div>
          <p id="cq-status" class="hint" role="status"></p>
        </form>
      </div>
    </section>

    <section id="cq-result" class="section section--short tint" aria-labelledby="cq-result-title" hidden>
      <div class="container stack gap-3">
        <h2 id="cq-result-title" class="h2" tabindex="-1">Side by side</h2>
        <p id="cq-summary" class="compare-summary"></p>
        <div id="cq-columns" class="compare-grid"></div>
        <div class="stack gap-2 tier-block compare-more">
          <h3 class="h3">Not sure about any of them?</h3>
          <p>Get up to 3 more quotes from local trades whose ID and insurance Hobwell has checked. Free, and your number stays private until you choose.</p>
          <div><a id="cq-brief" class="btn btn-secondary" href="/brief?utm_source=quote-compare">Get 3 more quotes</a></div>
        </div>
      </div>
    </section>`
}

// ---- Other ways in: forward the quote by email or WhatsApp ----

// Sits beside the paste form on desktop (GOV.UK two-thirds and one-third, DK-028): the other way to do the same task.
function forwardAside(inboxReady: boolean) {
  const inbox = QUOTE_INBOX()
  return `
        <aside class="span-4 card stack gap-2 side" aria-labelledby="forward-title">
          <h3 id="forward-title" class="h3">Or forward the quote to us</h3>
          <p>On WhatsApp: send the quote, a photo of it, the PDF, or the company’s name to <a class="link" href="${e(QUOTE_WHATSAPP.link)}" target="_blank" rel="noopener noreferrer">${e(QUOTE_WHATSAPP.display)}<span class="sr-only"> (opens WhatsApp)</span></a>. We reply in a minute with the company check and how the price compares.</p>
          ${inboxReady ? `<p>By email: forward it, with any PDF, to <a class="link" href="mailto:${e(inbox)}">${e(inbox)}</a>. We reply within minutes.</p>
          <p>Forward it <strong>as an attachment</strong> if you can. In Gmail, open the menu (the three dots) and choose Forward as attachment. In Outlook, choose More, then Forward as attachment. Then we can confirm it really came from them and wasn’t changed, and check any bank details in it.</p>` : ''}
          <p class="small">We don’t keep the quote.</p>
        </aside>`
}

// ---- The page ----

export function quoteCheckerPage(o: PriceCheckOptions) {
  const c = o.check
  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h1 id="page-title" class="h1 h1--result">Check your builder’s quote</h1>
          <p class="lead">${c ? 'Your price against typical UK prices for the job, and what to do next.' : 'Paste it, or upload a photo or PDF, to see what’s missing or risky. Or check just the price, or compare 2 or 3 quotes.'}</p>
          ${c ? '' : '<ul class="link-list inline-links"><li><a class="link" href="#form-title">Check the whole quote</a></li><li><a class="link" href="#price-check">Check the price only</a></li><li><a class="link" href="#compare">Compare 2 or 3 quotes</a></li></ul>'}
        </div>
      </div>
    </section>
    ${c ? priceResult(c, o) : ''}

    <section class="section section--short" aria-labelledby="form-title">
      <div class="container grid">
        <form id="qc-form" class="span-8 card stack gap-3" novalidate>
          <h2 id="form-title" class="h2">${c ? 'Check the whole quote too' : 'Check the whole quote'}</h2>
          <p class="small">Read in your browser. Your quote isn’t sent to us.</p>
          <div class="field">
            <label for="qc-text">Quote text</label>
            <p id="qc-hint" class="hint">Copy it from the email or PDF, or type the work, price and payment terms.</p>
            <p id="qc-error" class="error" role="alert">Error: paste a bit more of the quote, at least a few lines.</p>
            <textarea id="qc-text" maxlength="30000" aria-describedby="qc-hint qc-error"></textarea>
          </div>
          <div class="qc-actions">
            <button class="btn btn-main" type="submit">Check the quote</button>
            <label class="btn btn-secondary" for="qc-file">Upload a photo or PDF<input id="qc-file" type="file" accept="image/*,application/pdf" class="sr-only"></label>
          </div>
          <progress id="qc-progress" max="100" value="0" hidden></progress>
          <p id="qc-status" class="hint" role="status"></p>
          <p class="small">No quote to hand? <button type="button" id="qc-example" class="plain link">Try a risky example</button></p>
          <p id="qc-example-note" class="small" hidden>This is a made-up example with common traps.</p>
        </form>
        <!-- What the whole-quote check looks for, beside the box where people read their terms (P-090;
             runs/2027-01-01-quote-review.md). -->
        <aside class="span-4 card stack gap-2 side" aria-labelledby="includes-title">
          <h3 id="includes-title" class="h3">A good quote includes</h3>
          <ul class="ticks ticks--done">
            <li>A fixed price, in writing, and whether it includes VAT</li>
            <li>What work is included, and what isn’t</li>
            <li>When payments are due, in stages as work is done</li>
            <li>Start and finish dates, and any guarantee</li>
            <li>The company’s name, address and company number</li>
          </ul>
          <p class="small">From ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice')} consumer guidance.</p>
        </aside>
        ${forwardAside(o.inboxReady)}
      </div>
    </section>

    <section id="qc-result" class="section section--short tint" aria-labelledby="qc-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="qc-title" class="h2" tabindex="-1"></h2>
          <p id="qc-kind" class="small"></p>
          <dl id="qc-items" class="rows qc-rows"></dl>
          <div id="qc-extras" class="stack gap-1"></div>
          <div id="qc-reply" class="card stack gap-2" hidden>
            <h3 class="h3"><label for="qc-reply-text">Send these questions to the builder</label></h3>
            <p class="hint">Edit it if you like, then copy it or send it on WhatsApp.</p>
            <textarea id="qc-reply-text" rows="7"></textarea>
            <div class="qc-actions">
              <button type="button" id="qc-reply-copy" class="btn btn-secondary">Copy the message</button>
              <a id="qc-reply-whatsapp" class="btn btn-secondary" href="https://wa.me/" target="_blank" rel="noopener noreferrer">Send on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a>
            </div>
            <p id="qc-reply-status" class="hint" role="status"></p>
          </div>
          <form id="qc-feedback" class="stack gap-1">
            <label for="qc-note">Did we miss something in your quote? (optional)</label>
            <p class="hint">Only what you type here and which checks came up are sent. Never your quote.</p>
            <textarea id="qc-note" rows="3" maxlength="500"></textarea>
            <div><button class="btn btn-secondary btn-sm" type="submit">Send the note</button></div>
            <p id="qc-feedback-status" class="hint" role="status"></p>
          </form>
        </div>
      </div>
    </section>

    ${priceForm(o.jobs, c, o.prefillPrice)}
    ${compareSection(o.jobs)}

    <section class="section" aria-labelledby="qa-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="qa-title" class="h2">Questions people ask about builders’ quotes</h2>
          <details class="qa-item"><summary>How do I know if a quote is fair?</summary><p>Compare it with the typical UK range for the same job, and get at least 2 more written quotes for the same work. A price well above the range isn’t always wrong: ask what’s included before you decide.</p></details>
          <details class="qa-item"><summary>Is a quote legally binding in the UK?</summary><p>Yes. A quote is a fixed price: once you accept it, the builder can’t charge more unless you agree to extra work or the quote had an obvious mistake. An estimate is only a guide: the final bill can be higher, but it must be reasonable.</p></details>
          <details class="qa-item"><summary>Does a builder’s quote include VAT?</summary><p>Not always, so ask. A VAT-registered builder must charge it, and 20% added at the end is a big surprise. ${ext('https://www.tax.service.gov.uk/check-vat-number/enter-vat-details', 'Check their VAT number with HMRC')}.</p></details>
          <details class="qa-item"><summary>How much deposit can a builder ask for?</summary><p>There’s no legal limit. Keep it small and for materials, and pay the rest in stages as work is done. Half up front puts a lot of your money at risk.</p></details>
          <details class="qa-item"><summary>My builder wants cash. Is that illegal?</summary><p>No, but you lose proof of payment and the protection a card gives. Ask for a written invoice and pay by card or bank transfer.</p></details>
          <p class="small">Answers from ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice')} consumer guidance. Typical prices: <a class="link" href="/cost">every job we have prices for</a>.</p>
        </div>
      </div>
    </section>`

  const scripts = `<script src="/hobwell/quote-rules.js?v=f27d259c" defer></script>
  <script src="/hobwell/quote-engine.js?v=b111e157" defer></script>
  <script src="/hobwell/quote-checker.js?v=4" defer></script>
  <script src="/hobwell/compare.js?v=f568d899" type="module"></script>`

  return shellPage({
    title: c ? `Quote check: ${money(c.price)} for ${lowerFirst(c.job.name)} | Hobwell` : 'Check a builder’s quote before you sign | Hobwell',
    description: c
      ? `${money(c.price)} against a typical UK range of ${money(c.low)} to ${money(c.high)} for ${lowerFirst(c.job.name)}. Check your own quote free.`
      : 'Is your quote fair? Check the price against typical UK prices, or paste the quote to see what’s missing or risky. Free, in seconds.',
    path: PATH,
    // Every result is a job and price combination: only the plain page is indexed (canonical stays the plain path).
    robots: c ? 'noindex, follow' : undefined,
    image: c ? `${ORIGIN}/quote-check/og?${resultQuery(c)}` : undefined,
    imageAlt: c ? `${c.headline}, typical UK range ${money(c.low)} to ${money(c.high)}` : undefined,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a quote' }],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Check a builder’s quote: free UK quote and price check',
        description: 'Check a price you’ve been quoted against typical UK prices for common home jobs, or paste the quote to see what’s missing or risky.',
        url: `${ORIGIN}${PATH}`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
        publisher: { '@type': 'Organization', name: 'Hobwell', url: ORIGIN },
      },
    ],
    body,
    scripts,
  })
}
