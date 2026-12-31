import { shellPage } from '@/lib/pages/shell'

// The quote checker on the new design (draft at /draft/quote). Built from chapter 28's tool-page rules (Y-017 to
// Y-024), chapter 29 (what homeowners are told: written quotes, small deposits, staged payments, no cash, variations
// in writing: O-001 to O-005, O-011, O-015) and chapter 15 (verdict first, ready-to-send questions, next step).
// The same engine and rules as the live checker, all in the browser (public/hobwell/quote-checker.js).

export function quoteCheckerPage() {
  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h1 id="page-title" class="h1 h1--result">Check your builder’s quote</h1>
          <p class="lead">Paste it, or upload a photo or PDF. In seconds, see what’s missing or risky, with questions to send back.</p>
          <p class="small on-dark">Read in your browser. Your quote isn’t sent to us.</p>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="form-title">
      <div class="container grid">
        <form id="qc-form" class="span-8 card stack gap-3" novalidate>
          <h2 id="form-title" class="h2">Your builder’s quote</h2>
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

    <section class="section" aria-labelledby="good-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="good-title" class="h2">What a good quote includes</h2>
          <p>This is the advice from TrustMark, Citizens Advice and the Federation of Master Builders, in one list.</p>
          <ul class="ticks ticks--done">
            <li>A written, fixed price for the work, not an estimate</li>
            <li>What’s included and what isn’t, in enough detail to compare quotes</li>
            <li>Payment in stages as work is done, and a small deposit, if any, for materials</li>
            <li>How changes to the job are agreed and priced, in writing</li>
            <li>Start date, how long it will take, and the guarantee</li>
            <li>The company’s name, number and address, and a VAT number if VAT is added</li>
          </ul>
          <p class="small">Got 3 quotes? Compare them on the same points. Agreed at home or online? You usually have 14 days to cancel.</p>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="pay-title">
          <h3 id="pay-title" class="h3">Before you pay anything</h3>
          <p>Avoid cash. Paying more than £100 by credit card gives you extra protection under Section 75.</p>
          <a class="link link-block" href="/guides/check-builder-bank-details-before-paying">How to check a builder’s bank details</a>
        </aside>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="route-title">
      <div class="container grid top">
        <div class="section-head stack gap-2">
          <h2 id="route-title" class="h2">Check 4&nbsp;things before you pay a deposit</h2>
          <p>Checking the quote is number 1.</p>
        </div>
        <ol class="checks">
          <li class="step stack gap-1" data-step="1"><span class="num" aria-hidden="true">1</span><h3 class="h3">The quote’s terms</h3><p class="done small" data-done="1"></p><p>You’re here.</p></li>
          <li class="step stack gap-1" data-step="2"><span class="num" aria-hidden="true">2</span><h3 class="h3">The price</h3><p class="done small" data-done="2"></p><p>See typical UK prices for 56 common jobs.</p><a class="link link-block" href="/quote-check">Compare a price</a></li>
          <li class="step stack gap-1" data-step="3"><span class="num" aria-hidden="true">3</span><h3 class="h3">The company</h3><p class="done small" data-done="3"></p><p>Is it trading, are its accounts on time and has a director been banned?</p><a class="link link-block" href="/check">Check a company</a></li>
          <li class="step stack gap-1" data-step="4"><span class="num" aria-hidden="true">4</span><h3 class="h3">ID, insurance and registrations</h3><p class="done small" data-done="4"></p><p>Ask to see them before you pay.</p><a class="link link-block" href="/guides/questions-before-accepting-a-quote">What to ask a builder</a></li>
        </ol>
      </div>
    </section>`

  const scripts = `<script src="/hobwell/quote-rules.js?v=1a2078f8" defer></script>
  <script src="/hobwell/quote-engine.js?v=b111e157" defer></script>
  <script src="/hobwell/quote-checker.js?v=2" defer></script>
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
    title: 'Check a builder’s quote before you sign | Hobwell',
    description: 'Paste a builder’s quote or upload a photo or PDF. See what’s missing or risky in seconds, with questions to send back. Free, and your quote isn’t sent to us.',
    path: '/tools/quote-analyser',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a quote' }],
    body,
    scripts,
  })
}
