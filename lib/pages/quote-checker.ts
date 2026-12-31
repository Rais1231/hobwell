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

    <section class="section" aria-labelledby="qa-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="qa-title" class="h2">Questions people ask about builders’ quotes</h2>
          <details class="qa-item"><summary>What should a builder’s quote include?</summary>
            <ul class="ticks ticks--done">
              <li>A fixed price, in writing, and whether it includes VAT</li>
              <li>What work is included, and what isn’t</li>
              <li>When payments are due, in stages as work is done</li>
              <li>Start and finish dates, and any guarantee</li>
              <li>The company’s name, address and company number</li>
            </ul></details>
          <details class="qa-item"><summary>Is a quote legally binding in the UK?</summary><p>A quote is a fixed price: once you accept it, the builder can’t charge more for the same work. An estimate is only a guide, so the final bill can be higher.</p></details>
          <details class="qa-item"><summary>Does a builder’s quote include VAT?</summary><p>Not always, so ask. A VAT-registered builder must charge it, and 20% added at the end is a big surprise. <a class="link" href="https://www.tax.service.gov.uk/check-vat-number/enter-vat-details" target="_blank" rel="noopener noreferrer">Check their VAT number with HMRC<span class="sr-only"> (opens in a new tab)</span></a>.</p></details>
          <details class="qa-item"><summary>How much deposit can a builder ask for?</summary><p>There’s no legal limit. Keep it small and for materials, and pay the rest in stages as work is done. Half up front puts a lot of your money at risk.</p></details>
          <details class="qa-item"><summary>My builder wants cash. Is that illegal?</summary><p>No, but you lose proof of payment and the protection a card gives. Ask for a written invoice and pay by card or bank transfer.</p></details>
          <p class="small">Answers from <a class="link" href="https://www.citizensadvice.org.uk/consumer/" target="_blank" rel="noopener noreferrer">Citizens Advice<span class="sr-only"> (opens in a new tab)</span></a> consumer guidance.</p>
        </div>
      </div>
    </section>`

  const scripts = `<script src="/hobwell/quote-rules.js?v=1a2078f8" defer></script>
  <script src="/hobwell/quote-engine.js?v=b111e157" defer></script>
  <script src="/hobwell/quote-checker.js?v=3" defer></script>`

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
