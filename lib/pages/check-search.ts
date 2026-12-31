import { shellPage } from '@/lib/pages/shell'

// The "Check a builder" tool page on the new design (draft at /draft/check). Built from chapter 28's tool-page rules
// (Y-017 to Y-024: start with the input, say what you'll get and how long, show an example, privacy at the input),
// chapter 29 (sole traders, registers, VAT: O-007, O-008, O-026, O-027) and the homepage's components and word list.

export function checkSearchPage() {
  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Check a builder</h1>
            <p class="lead">Type their company name, company number or phone number. In seconds, see what the official record says.</p>
          </div>
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder" novalidate>
            <div class="field">
              <label for="q">Builder’s name, company number or phone number</label>
              <p id="q-hint" class="hint">For example Smith Building Ltd, 01840419 or 01494&nbsp;123456.</p>
              <div class="search">
                <input id="q" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" aria-describedby="q-hint" data-suggest-go data-suggest-status="q-status">
                <button class="btn btn-main" type="submit">Check this builder</button>
                <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
              </div>
              <p id="q-status" class="sr-only" role="status"></p>
            </div>
          </form>
          <p class="small">Free. <span class="nowrap">No sign-up.</span> The builder never knows it was you.</p>
          <p class="small">Not sure what you’ll see? <a class="link" href="/check/01840419">Try it on Wickes Building Supplies</a></p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="see-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="see-title" class="h2">What you’ll see about a company</h2>
          <ul class="ticks ticks--done">
            <li>Whether it’s trading, or closing, dissolved or being struck off</li>
            <li>Whether its accounts and yearly statement are on time, year by year</li>
            <li>Any insolvency, or a court petition to close it</li>
            <li>Whether its official address is working, and changes of directors</li>
            <li>Whether Hobwell has checked its ID and insurance</li>
            <li>Questions to ask that fit what the record shows</li>
          </ul>
          <p class="small">Read from Companies House, never more than a day old. Hobwell is an independent company, not part of Companies House or the government.</p>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="limits-title">
          <h2 id="limits-title" class="h3">What a check can’t tell you</h2>
          <p>The record shows how a company is run, not how good its work is. Always ask for written quotes and proof of insurance too.</p>
          <a class="link link-block" href="/guides/questions-before-accepting-a-quote">What to ask a builder</a>
        </aside>
      </div>
    </section>

    <section id="not-a-company" class="section section--short tint" aria-labelledby="sole-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="sole-title" class="h2">Not a limited company?</h2>
          <p>Sole traders and partnerships aren’t on the company register. You can still check:</p>
          <ul class="ticks">
            <li><strong>Their phone number:</strong> type it in the box above to see what kind of number it is.</li>
            <li><strong>Their VAT number</strong>, if the quote adds VAT: <a class="link" href="https://www.tax.service.gov.uk/check-vat-number/enter-vat-details" target="_blank" rel="noopener noreferrer">check it with HMRC<span class="sr-only"> (opens in a new tab)</span></a>.</li>
            <li><strong>Gas work:</strong> the engineer must be on the <a class="link" href="https://www.gassaferegister.co.uk/" target="_blank" rel="noopener noreferrer">Gas Safe Register<span class="sr-only"> (opens in a new tab)</span></a>.</li>
            <li><strong>Electrical work:</strong> look them up on the <a class="link" href="https://www.electricalcompetentperson.co.uk/" target="_blank" rel="noopener noreferrer">electrical competent person register<span class="sr-only"> (opens in a new tab)</span></a>.</li>
            <li><strong>Windows and doors:</strong> ask for <a class="link" href="https://www.fensa.org.uk/" target="_blank" rel="noopener noreferrer">FENSA<span class="sr-only"> (opens in a new tab)</span></a> registration or building control sign-off.</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="route-title">
      <div class="container grid top">
        <div class="section-head stack gap-2">
          <h2 id="route-title" class="h2">Check 4&nbsp;things before you pay a deposit</h2>
          <p>All 4 are free. Checking the company is number 3.</p>
        </div>
        <ol class="checks">
          <li class="step stack gap-1" data-step="1"><span class="num" aria-hidden="true">1</span><h3 class="h3">The quote’s terms</h3><p class="done small" data-done="1"></p><p>We flag a big deposit, a request for cash, missing VAT or no guarantee.</p><a class="link link-block" href="/tools/quote-analyser">Check a quote</a></li>
          <li class="step stack gap-1" data-step="2"><span class="num" aria-hidden="true">2</span><h3 class="h3">The price</h3><p class="done small" data-done="2"></p><p>See typical UK prices for 56 common jobs.</p><a class="link link-block" href="/quote-check">Compare a price</a></li>
          <li class="step stack gap-1" data-step="3"><span class="num" aria-hidden="true">3</span><h3 class="h3">The company</h3><p class="done small" data-done="3"></p><p>Is it trading, are its accounts on time and has a director been banned?</p><a class="link link-block" href="#q" data-focus="q">Check a company</a></li>
          <li class="step stack gap-1" data-step="4"><span class="num" aria-hidden="true">4</span><h3 class="h3">ID, insurance and registrations</h3><p class="done small" data-done="4"></p><p>Ask to see them before you pay.</p><a class="link link-block" href="/guides/questions-before-accepting-a-quote">What to ask a builder</a></li>
        </ol>
      </div>
    </section>`

  // Marks finished checks from the site's one journey store (public/hobwell/journey.js).
  const scripts = `<script src="/hobwell/suggest.js" defer></script>
  <script>
    (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('hobwell:checks-done') || '{}');
        Object.keys(saved).filter(n => Date.now() - Number(saved[n]) < 30 * 24 * 60 * 60 * 1000).forEach(n => {
          const note = document.querySelector('[data-done="' + n + '"]');
          if (note) { note.textContent = 'Done'; note.closest('.step').classList.add('is-done'); }
        });
      } catch {}
    })();
  </script>`

  return shellPage({
    title: 'Check a builder before you pay | Hobwell',
    description: 'Check a builder’s company record in seconds: trading, accounts on time, insolvency and banned directors. Free, no sign-up, and the builder never knows.',
    path: '/check',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder' }],
    body,
    scripts,
  })
}
