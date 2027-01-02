import { escapeHtml } from '@/lib/page-template'
import { BOOKMARKLET_HREF } from '@/lib/pages/bookmarklet'
import { shellPage } from '@/lib/pages/shell'

// The "Check a builder" page on the new design: the search, its results, and every other way to check a builder the
// old /check page had (phone numbers, websites, the bookmarklet, numbers read by the browser extension, the trade
// registers for sole traders). Built from chapter 28's tool-page rules (Y-017 to Y-024: start with the input, say what
// you'll get and how long, show an example, privacy at the input) and search-results rules (Y-087 to Y-090: say what
// was searched and how many, most relevant first with key facts, a no-results answer with suggestions, keep the box
// filled), chapter 29 (sole traders, registers, VAT: O-007, O-008, O-026, O-027) and the homepage's components.

const e = escapeHtml

// The ten things a check reads (old page's "What we read"), in the visitor's words.
const READS: [string, string][] = [
  ['Active on the register', 'Not dissolved, in liquidation or administration.'],
  ['Accounts filed on time', 'Late accounts can mean disorganisation, or money trouble.'],
  ['Yearly statement on time', 'A ten-minute form confirming who runs the company.'],
  ['No insolvency history', 'Whether people it owed have been left unpaid before.'],
  ['Not facing strike-off', 'Companies House can remove companies that stop filing.'],
  ['A working official address', 'Where legal letters and complaints actually arrive.'],
  ['Steady leadership', 'Unusual director changes in the last 12 months.'],
  ['Directors not disqualified', 'Matched on full name and month and year of birth.'],
  ['Trading for two years or more', 'New isn’t bad, but scams often use fresh companies.'],
  ['Pays suppliers within 60 days', 'From the government’s payment reports, for large firms.'],
]

// The four answers a check gives (old page's "What you'll see"), with the same colours as every answer on the site.
const ANSWERS: [string, string, string][] = [
  ['is-serious', 'Serious warning signs', 'Stop and understand it before paying.'],
  ['is-ask', 'Ask questions first', 'Things a good business can explain in a sentence.'],
  ['', 'New business: too early to tell', 'Under a year old, with nothing else to ask about.'],
  ['is-clear', 'In good standing', 'Keeps up with its legal obligations.'],
]

const ext = (href: string, text: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${text}<span class="sr-only"> (opens in a new tab)</span></a>`

// "Or paste their website": the other way in to the same check, so on desktop it sits in the top band's right-hand
// third beside the main search (GOV.UK two-thirds and one-third, DK-028); on phones it follows the search.
const siteForm = () => `
        <form class="span-4 stack gap-2 side offer side-form" novalidate data-site-form>
          <h2 id="site-title" class="h3"><label for="site-input">Or paste their website</label></h2>
          <p id="site-hint" class="hint">For example oakandform.co.uk. UK companies must show their company number on their website. We’ll find it and open the check.</p>
          <div class="search">
            <input id="site-input" type="url" inputmode="url" autocomplete="off" spellcheck="false" aria-describedby="site-hint">
            <button class="btn btn-secondary" type="submit">Find the company</button>
          </div>
          <div role="status" data-site-status></div>
          <p class="small desktop-only">On a computer? Drag <a class="link" href="${BOOKMARKLET_HREF}">Check with Hobwell</a> to your bookmarks bar, then click it on any builder’s website or directory listing. It finds their company, VAT and Gas Safe numbers on the page and opens the check.</p>
        </form>`

export function checkSearchPage(q = '') {
  const query = q.trim().slice(0, 80)
  // A phone number gets its answer under the box, not a list of companies.
  const isPhone = /^(?:\+44|0044|0)[\d\s()-]{9,16}$/.test(query) && query.replace(/\D/g, '').length >= 10
  // A name search needs at least 2 characters, the same limit the script below enforces.
  const listing = query.trim().length >= 2 && !isPhone
  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Check a builder</h1>
            <p class="lead">Type their company name, company number or phone number. In seconds, see what the official record says.</p>
          </div>
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder" novalidate data-check-form>
            <div class="field">
              <label for="q">Builder’s name, company number or phone number</label>
              <p id="q-hint" class="hint">For example Smith Building Ltd, 01840419 or 01494&nbsp;123456.</p>
              <div class="search">
                <input id="q" name="q" type="search" value="${e(query)}" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" aria-describedby="q-hint" data-suggest-go data-suggest-status="q-status">
                <button class="btn btn-main" type="submit">Check this builder</button>
                <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
              </div>
              <p id="q-status" class="sr-only" role="status"></p>
            </div>
          </form>
          <p class="on-dark" role="status" data-search-status></p>
          <p class="small">Free. <span class="nowrap">No sign-up.</span> The builder never knows it was you.</p>
          <p class="small">Not sure what you’ll see? <a class="link" href="/check/01840419">Try it on Wickes Building Supplies</a></p>
          <!-- Browse beside search (G-034 hub pages, G-031 within 3 clicks; runs/2027-01-02-free-tools-nav.md). -->
          <p class="small">Or browse <a class="link" href="/check/companies">local companies A to Z</a>, by town and trade.</p>
        </div>
        ${siteForm()}
      </div>
    </section>

    <section id="results" class="section section--short" aria-labelledby="results-title" ${listing ? '' : 'hidden'}>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="results-title" class="h2">Companies matching “<span data-results-query>${e(query)}</span>”</h2>
          <p role="status" data-results-count>${listing ? 'Searching Companies House…' : ''}</p>
          <ul class="result-list" data-results-list></ul>
          <div class="stack gap-1" data-no-results hidden>
            <p>No company with that name on the register. You could:</p>
            <ul class="ticks">
              <li>Check the spelling, or try fewer words (for example just “Oak Form” instead of “Oak & Form Joinery Ltd”).</li>
              <li>Ask them for their company number. It’s on every invoice and website by law.</li>
              <li><a class="link" href="#site-title">Paste their website</a> and we’ll find the number for you.</li>
              <li>If they’re a sole trader, they won’t be on the register: <a class="link" href="#not-a-company">here’s how to check them</a>.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section id="from-page" class="section section--short" aria-labelledby="from-page-title" hidden>
      <div class="container grid">
        <div class="span-8 card stack gap-1">
          <h2 id="from-page-title" class="h3">Found on their page</h2>
          <ul class="ticks" data-from-page-list></ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="see-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="see-title" class="h2">Is the company registered and trading?</h2>
          <p>You get one of four plain answers, then exactly why, with a link to the official record for every point.</p>
          <ul class="answer-list">
            ${ANSWERS.map(([cls, label, what]) => `<li><span class="badge ${cls}">${label}</span> <span>${what}</span></li>`).join('')}
          </ul>
          <h3 class="h3">The ten things a check reads</h3>
          <dl class="facts">
            ${READS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
          </dl>
          <p class="small">Read from Companies House, never more than a day old. Works for any UK limited company or LLP. Hobwell is an independent company, not part of Companies House or the government. <a class="link" href="/rules#checks-title">How Hobwell reads the record</a>.</p>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="limits-title">
          <h2 id="limits-title" class="h3">What a check can’t tell you</h2>
          <p>The record shows how a company is run, not how good its work is. It doesn’t show insurance or qualifications, so we never pretend it does.</p>
          <p>Adding VAT to the quote? ${ext('https://www.tax.service.gov.uk/check-vat-number/enter-vat-details', 'Check their VAT number with HMRC')}.</p>
        </aside>
      </div>
    </section>

    <section id="not-a-company" class="section section--short tint" aria-labelledby="sole-title">
      <div class="container grid">
        <div class="span-12 stack gap-3">
          <h2 id="sole-title" class="h2">Not a limited company?</h2>
          <p>Sole traders and partnerships aren’t on the company register. Ask for their full name and trading address, then check whichever of these fits the job:</p>
          <ul class="ticks cols-2">
            <li><strong>Their phone number:</strong> type it in the box above to see what kind of number it is.</li>
            <li><strong>Their VAT number</strong>, if the quote adds VAT: ${ext('https://www.tax.service.gov.uk/check-vat-number/enter-vat-details', 'check it with HMRC')}.</li>
            <li><strong>Gas work:</strong> anyone working on gas must be on the ${ext('https://www.gassaferegister.co.uk/find-an-engineer-or-check-the-register/', 'Gas Safe Register')}, by law.</li>
            <li><strong>Electrical work:</strong> look them up on the ${ext('https://www.electricalcompetentperson.co.uk/', 'electrical competent person register')}.</li>
            <li><strong>Windows and doors:</strong> ask for ${ext('https://www.fensa.org.uk/', 'FENSA')} registration or building control sign-off.</li>
            <li><strong>Any trade in your home:</strong> ${ext('https://www.trustmark.org.uk/', 'TrustMark')} is the government-endorsed scheme.</li>
          </ul>
          <p>Or ask if they’re checked on Hobwell. We check sole traders the same way as companies: photo ID, public liability insurance, and their trade registration where the job needs one. Not being a company is never a mark against anyone.</p>
          <p class="small">A sole trader yourself? <a class="link" href="/sign-up?as=trade">Get checked free</a>.</p>
        </div>
      </div>
    </section>`

  const scripts = `<script src="/hobwell/suggest.js" defer></script>
  <script>
  (() => {
    const $ = s => document.querySelector(s);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const titleCase = s => s.toLowerCase().replace(/\\b([a-z])/g, c => c.toUpperCase());
    const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };
    const looksLikePhone = q => /^(?:\\+44|0044|0)[\\d\\s()-]{9,16}$/.test(q) && q.replace(/\\D/g, '').length >= 10;
    const companyNumber = q => { const s = q.toUpperCase().replace(/\\s+/g, ''); return /^\\d{6,8}$/.test(s) ? s.padStart(8, '0') : /^[A-Z]{2}\\d{6}$/.test(s) ? s : null; };
    const input = $('#q'), status = $('[data-search-status]');
    const results = $('#results'), list = $('[data-results-list]'), count = $('[data-results-count]'), none = $('[data-no-results]');
    // Start reading a company's record when someone shows intent, so its page is ready when they click (old page).
    const warmed = new Set();
    const warm = n => { if (!n || warmed.has(n) || warmed.size >= 6) return; warmed.add(n); fetch('/api/check/report?n=' + encodeURIComponent(n), { priority: 'low' }).catch(() => {}); };
    list.addEventListener('pointerover', ev => warm(ev.target.closest('[data-warm]')?.dataset.warm));
    list.addEventListener('focusin', ev => warm(ev.target.closest('[data-warm]')?.dataset.warm));

    async function checkPhone(q) {
      results.hidden = true;
      status.textContent = 'Checking that number…';
      try {
        const res = await fetch('/api/check/phone?n=' + encodeURIComponent(q));
        const data = await res.json();
        if (!res.ok) {
          status.textContent = res.status === 429 ? 'You’ve checked a lot of numbers in a short time. Try again later.' : data.error === 'bad-number' ? 'That doesn’t look like a UK phone number. Check the digits and try again.' : 'We couldn’t check that number just now. Please try again in a minute.';
          return;
        }
        const b = (data.businesses || [])[0];
        status.innerHTML = esc(data.text) + (b && data.businesses.length === 1 ? ' <a class="link" href="/r/' + encodeURIComponent(b.id) + '">See their record</a>' + (b.companyNumber ? ' · <a class="link" href="/check/' + encodeURIComponent(b.companyNumber) + '">Company check</a>' : '') : ' Sole traders don’t have a company number: <a class="link" href="#not-a-company">see what to check instead</a>.');
        track('Phone checked');
      } catch { status.textContent = 'We couldn’t check that number just now. Please try again in a minute.'; }
    }

    // After a search, bring the results into view and announce them, so it's clear something happened (CJ-046, GJ-037).
    function showResults() {
      const heading = $('#results-title');
      if (!heading || results.hidden) return;
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }

    async function search(q) {
      status.textContent = '';
      results.hidden = false;
      $('[data-results-query]').textContent = q;
      list.replaceChildren();
      none.hidden = true;
      count.textContent = 'Searching Companies House…';
      try {
        const res = await fetch('/api/check/suggest?q=' + encodeURIComponent(q));
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          count.textContent = res.status === 429 ? 'You’ve searched a lot in a short time. Try again in a few minutes.' : data.error === 'bot-detected' ? 'We couldn’t confirm you’re a person. Please refresh the page and try again.' : 'Companies House didn’t answer just now. Please try again in a minute.';
          return;
        }
        // Companies House search is fuzzy: it returns loose matches even for a wrong name. Names containing every word
        // typed come first, and when none do, say so, so nobody checks the wrong company (chapter 35, CJ-093).
        const norm = t => String(t).toLowerCase().replace(/&/g, ' and ').replace(/\\b(ltd|limited|llp|plc|the|and|co|company|uk)\\b/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\\s+/g, ' ').trim();
        const words = norm(q).split(' ').filter(w => w.length > 1);
        const isClose = i => words.length > 0 && words.every(w => norm(i.name).includes(w));
        const items = [...(data.items || []).filter(isClose), ...(data.items || []).filter(i => !isClose(i))];
        const closeCount = items.filter(isClose).length;
        count.innerHTML = !items.length ? ''
          : closeCount ? esc(items.length + (items.length === 1 ? ' company' : ' companies') + ' found. Choose the one whose name and number match your quote or invoice.')
          : esc('No company called “' + q + '” on the register. These are the nearest names: only choose one if it matches your quote or invoice exactly.') + ' <a class="link" href="#not-a-company">Sole trader? See what to check instead</a>.';
        none.hidden = items.length > 0;
        list.innerHTML = items.map(i => '<li><a class="result-item" href="/check/' + encodeURIComponent(i.number) + '" data-warm="' + esc(i.number) + '">'
          + '<span class="result-name">' + esc(titleCase(i.name)) + '</span>'
          + '<span class="small">' + esc(i.number) + (i.since ? ' · since ' + esc(i.since) : '') + (i.place ? ' · ' + esc(i.place) : '') + '</span>'
          + (i.status ? '<span class="badge ' + (i.active ? 'is-clear' : 'is-serious') + '">' + esc(i.status) + '</span>' : '')
          + '</a></li>').join('');
        track('Search results shown', { found: items.length, close: closeCount });
        showResults();
      } catch { count.textContent = 'Companies House didn’t answer just now. Please try again in a minute.'; }
    }

    function run(q, push) {
      q = q.trim();
      if (!q) return;
      if (push) history.replaceState(null, '', '/check?q=' + encodeURIComponent(q));
      const n = companyNumber(q);
      if (n) { location.href = '/check/' + n; return; }
      if (looksLikePhone(q)) return checkPhone(q);
      if (q.length < 2) { results.hidden = true; status.textContent = 'Type at least 2 letters of the company name, or its number.'; input.focus(); return; }
      track('Check started', { via: 'search' });
      search(q);
    }

    $('[data-check-form]').addEventListener('submit', ev => { ev.preventDefault(); run(input.value, true); });
    const start = new URLSearchParams(location.search).get('q');
    if (start) run(start.slice(0, 80), false);

    // "Or paste their website": find the company number on the site (old page; /check?site= runs it straight away).
    const siteForm = $('[data-site-form]'), siteInput = $('#site-input'), siteStatus = $('[data-site-status]'), siteBtn = siteForm.querySelector('button');
    async function lookup(url) {
      siteBtn.disabled = true;
      siteStatus.textContent = 'Reading their website…';
      try {
        const res = await fetch('/api/check/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          siteStatus.textContent = data.error === 'bad-url' ? 'That doesn’t look like a website address. Try something like oakandform.co.uk.' : data.error === 'rate-limited' ? 'Lots of checks just now. Please try again in a few minutes.' : 'We couldn’t read that website (some sites block automatic visits). Look for “Company No.” in its footer, or search by name above.';
          return;
        }
        track('Website checked', { found: data.companies.length });
        const link = c => '<a class="link" href="/check/' + encodeURIComponent(c.number) + '">' + esc(c.name) + '</a> <span class="small">(' + esc(c.number) + ')</span>';
        if (data.companies.length === 1 && data.newDomain) { siteStatus.innerHTML = '<p>Found ' + esc(data.companies[0].name) + '. One thing first: ' + esc(data.newDomain) + ' <a class="link" href="/check/' + encodeURIComponent(data.companies[0].number) + '">See the company check</a></p>'; return; }
        if (data.companies.length === 1) { siteStatus.textContent = 'Found ' + data.companies[0].name + '. Opening its check…'; location.href = '/check/' + encodeURIComponent(data.companies[0].number); return; }
        if (data.companies.length > 1) { siteStatus.innerHTML = '<p>This website mentions more than one company. Which one are you hiring?</p><ul class="link-list">' + data.companies.map(c => '<li>' + link(c) + '</li>').join('') + '</ul>'; return; }
        siteStatus.innerHTML = '<p>We couldn’t find a company number on ' + esc(data.host) + '. UK limited companies must show it on their website, usually in the footer or on the contact page. Sole traders don’t have one. <button type="button" class="plain link" data-site-name>Search for “' + esc(data.name) + '” by name</button></p>';
        $('[data-site-name]').addEventListener('click', () => { input.value = data.name; run(data.name, true); input.focus(); });
      } catch { siteStatus.textContent = 'That didn’t work. Please try again.'; }
      finally { siteBtn.disabled = false; }
    }
    siteForm.addEventListener('submit', ev => { ev.preventDefault(); const url = siteInput.value.trim(); if (url) lookup(url); });
    const params = new URLSearchParams(location.search);
    const site = params.get('site');
    if (site) { siteInput.value = site.slice(0, 500); history.replaceState(null, '', location.pathname); lookup(site); }

    // Numbers the bookmarklet or browser extension read on a builder's page when no company was found (?vat=, ?gas=).
    const vat = (params.get('vat') || '').replace(/\\D/g, ''), gas = (params.get('gas') || '').replace(/\\D/g, '');
    if (vat.length === 9 || gas.length >= 6) {
      const box = $('#from-page'), fl = $('[data-from-page-list]');
      const item = (text, l) => { const li = document.createElement('li'); li.textContent = text; if (l) { const a = Object.assign(document.createElement('a'), { href: l.href, target: '_blank', rel: 'noopener noreferrer', className: 'link', textContent: l.text }); li.append(' ', a); } fl.append(li); box.hidden = false; };
      if (gas.length >= 6) item('Gas Safe number ' + gas + '. Hobwell hasn’t checked it: look it up on the official register, and ask to see the engineer’s Gas Safe ID card when they arrive.', { href: 'https://www.gassaferegister.co.uk/find-an-engineer-or-check-the-register/', text: 'Gas Safe Register' });
      if (vat.length === 9) fetch('/api/check/vat?n=' + vat + '&company=', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => item(d && d.text ? d.text.replace('on the quote', 'on their page') : 'VAT number ' + vat + '.')).catch(() => item('VAT number ' + vat + '.'));
    }
  })();
  </script>`

  return shellPage({
    title: isPhone ? 'Phone number check | Hobwell' : listing ? `Companies matching “${query}” | Hobwell` : 'Check a builder before you pay | Hobwell',
    description: 'Check a builder’s company record in seconds: trading, accounts on time, insolvency and banned directors. Free, no sign-up, and the builder never knows.',
    path: '/check',
    // A search result page is for the person searching, not for search engines (Google: don't index internal search).
    robots: query ? 'noindex, follow' : undefined,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder' }],
    body,
    scripts,
  })
}
