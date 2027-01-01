import { foundingStatus, FOUNDING_FREE_JOBS, FOUNDING_PLACES } from '@/lib/founding'
import { liveMode, MATCH_FEE_BANDS } from '@/lib/match-fees'
import { SERVICES } from '@/lib/credentials'
import { escapeHtml } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import { SUPPORT_PACKAGES } from '@/lib/support-orders'
import { unmatchedDemand } from '@/lib/recruitment'

const GOOGLE_DAYS = 3 // lib/google-promise.ts WORKING_DAYS

// For trades, built from scratch (runs/2026-12-31-trades-rebuild.md). Questions trades really search (Google UK,
// 31 Dec 2026): "how to get more work as a plumber", "how do builders find work", "is Checkatrade worth it for
// tradesmen", "MyBuilder cost per month", "how does MyBuilder make money". Structure from chapter 28 (Y-045 to Y-052);
// every fact read from the code that runs it (lib/match-fees.ts, lib/matching.ts, lib/founding.ts,
// lib/credentials.ts). Nothing carried over from the old /business page.

const pounds = (pence: number) => '£' + pence / 100

// Admin support is scoped per business, so it's a request by email, never a checkout (lib/support-orders.ts).
const ADMIN = { name: 'Admin support', price: 'from £150 a month', summary: 'Up to 6 hours a month of quotes, invoices, chasing late payments, inbox, bookings and records for your accountant. Agreed with you before anything is charged; cancel before your next billing date.' }

/** Paid business support (old page's "Grow with Hobwell" and its booking form). Names, prices and what's included
 *  come from lib/support-orders.ts, the same list the server charges from: the browser picks a package, never a price. */
function supportHtml() {
  const pkgs = Object.entries(SUPPORT_PACKAGES) as [string, { name: string; pence: number; summary: string }][]
  const cards = [
    ...pkgs.map(([key, p]) => `<li class="card stack gap-1"><h3 class="h3">${escapeHtml(p.name)}</h3><p class="price">${pounds(p.pence)} <span class="small">one-off, paid when you book</span></p><p>${escapeHtml(p.summary)}.</p><p><button type="button" class="plain link link-tap" data-package="${key}">Book this<span class="sr-only">: ${escapeHtml(p.name)}</span></button></p></li>`),
    `<li class="card stack gap-1"><h3 class="h3">${ADMIN.name}</h3><p class="price">${ADMIN.price}</p><p>${ADMIN.summary}</p><p><button type="button" class="plain link link-tap" data-package="admin">Ask about it</button></p></li>`,
  ].join('')
  const options = [...pkgs.map(([key, p]) => `<option value="${key}" data-price="${pounds(p.pence)}">${escapeHtml(p.name)} · ${pounds(p.pence)}</option>`), `<option value="admin" data-price="${ADMIN.price}">${ADMIN.name} · ${ADMIN.price} (ask first)</option>`].join('')
  return `<section id="support" class="section" aria-labelledby="support-title">
      <div class="container stack gap-3">
        <div class="stack gap-3 measure">
          <h2 id="support-title" class="h2">Help with the business side</h2>
          <p>Fixed-price help from the Hobwell team, on WhatsApp by text so everything is written down. Paid by card before work starts.</p>
        </div>
        <ul class="support-grid">${cards}</ul>
        <p class="small measure">Google listing: set up within ${GOOGLE_DAYS} working days of us having your details and access to your Google account, or your money back automatically. The listing stays in your own account. Verification and rankings are up to Google, so we can’t promise those.</p>
      </div>
    </section>

    <section id="forms" class="section section--short tint" aria-labelledby="book-title">
      <div class="container grid">
        <form id="book-form" class="span-8 card stack gap-2" novalidate>
          <h2 id="book-title" class="h2">Book business support</h2>
          <div class="notice stack gap-1" role="status" data-book-return hidden></div>
          <div data-book-again hidden><button type="button" class="btn btn-secondary" data-book-show>Book something else</button></div>
          <!-- The form opens when a package is chosen (Q-050, F-008; runs/2027-01-01-trades-review.md). -->
          <p data-book-intro>Choose <strong>Book this</strong> on a package above, or <button type="button" class="plain link link-tap" data-book-show>book something else</button>.</p>
          <div class="stack gap-2" data-book-fields hidden>
          <div class="field"><label for="book-package">Package</label><select id="book-package" name="package">${options}</select></div>
          <div class="field"><label for="book-name">Your name</label><p class="error" id="book-name-error"></p><input id="book-name" name="name" autocomplete="name" required minlength="2" maxlength="120" aria-describedby="book-name-error"></div>
          <div class="field"><label for="book-email">Email</label><p class="error" id="book-email-error"></p><input id="book-email" name="email" type="email" autocomplete="email" spellcheck="false" required maxlength="200" aria-describedby="book-email-error"></div>
          <div class="field"><label for="book-about">What would you like help with?</label><p class="error" id="book-about-error"></p><textarea id="book-about" name="about" rows="4" required minlength="10" maxlength="2000" aria-describedby="book-about-error"></textarea></div>
          <label class="check-row"><input type="checkbox" id="book-start" name="start-now"> Please start straight away. I understand that if I cancel within 14 days, I pay only for work already done.</label>
          <p><strong>Price:</strong> <span data-book-total></span></p>
          <div><button id="book-submit" class="btn btn-main" type="submit">Continue to secure payment</button></div>
          <p class="hint" role="status" data-form-status></p>
          <p class="small">You pay on Stripe’s secure page; Hobwell never sees your card. Buying as an individual? You can cancel within 14 days. This is practical business help, not regulated tax, legal or financial advice: when you need that, we’ll point you to a qualified professional.</p>
          </div>
        </form>
      </div>
    </section>`
}

/** Fee calculator, arrival notes (?claim=, ?invite=, ?quoted=, ?paid=, ?cancelled=) and the booking form. */
function pageScript(bands: { upTo: number | null; fee: number }[]) {
  return `<script>
  (() => {
    const $ = s => document.querySelector(s);
    const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };
    const p = new URLSearchParams(location.search);
    const BANDS = ${JSON.stringify(bands)};
    const money = v => v.toLocaleString('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

    const calc = $('#calc-total'), out = $('#calc-result');
    const work = () => {
      const total = Math.min(100000, Math.max(0, Number(calc.value) || 0));
      if (!total) { out.textContent = 'Enter a quote total to see the fee.'; return; }
      const band = BANDS.find(b => b.upTo === null || total < b.upTo) || BANDS[BANDS.length - 1];
      out.innerHTML = 'Fee <strong>' + money(band.fee) + '</strong>, so you keep <strong>' + money(Math.max(0, total - band.fee)) + '</strong>. Charged once, when the homeowner chooses you. If they never get in touch, tell us between 7 and 30 days later and we refund it.';
    };
    calc.addEventListener('input', work);
    $('[data-fee-calc]').addEventListener('submit', e => e.preventDefault());

    // Where they came from. Only a valid company number, Hobwell's own services and a postcode district are shown,
    // so a tampered link can't put words on the page.
    const arrival = $('[data-arrival]');
    const say = text => { arrival.textContent = text; arrival.hidden = false; };
    const claim = (p.get('claim') || '').toUpperCase().replace(/\\s+/g, '');
    if (/^(\\d{8}|[A-Z]{2}\\d{6})$/.test(claim)) {
      // Kept for a week so it survives the sign-up email opening a new tab; the trade profile page fills it in.
      try { localStorage.setItem('hobwell-claim', JSON.stringify({ n: claim, at: Date.now() })); } catch {}
      const asked = p.get('asked') === '1';
      say(asked
        ? 'A customer asked to see your details before going ahead. Add your photo ID, insurance and any trade registrations, free. Once they’re checked, you get one link to send any customer.'
        : 'You’re claiming company ' + claim + '. Join free and we’ll add it to your profile. Once your ID and insurance are checked, its company check shows as verified.');
      document.querySelectorAll('[data-join]').forEach(a => { a.href = '/sign-up?as=trade&claim=' + encodeURIComponent(claim); });
      track('Claim started', { asked });
      if (asked) fetch('/api/check/ask?number=' + encodeURIComponent(claim), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => { if (d && d.asks >= 2) arrival.textContent += ' ' + d.asks + ' customers have asked so far.'; }).catch(() => {});
    } else if (p.get('invite') === '1') {
      const SERVICES = ${JSON.stringify(SERVICES)};
      const service = SERVICES.includes(p.get('service')) ? p.get('service') : '';
      const area = (p.get('area') || '').toUpperCase().slice(0, 4);
      say('A homeowner' + (/^[A-Z]{1,2}\\d[A-Z\\d]?$/.test(area) ? ' near ' + area : '') + ' asked you to quote' + (service ? ' for ' + service.toLowerCase() + ' work' : '') + ' on Hobwell. Join free: once your ID and insurance are checked and you cover their area, their job is offered to you.');
      track('Invite opened', { service });
    } else if (p.get('quoted') === '1') {
      say('A customer asked to see your details before going ahead with your quote. Add your photo ID, insurance and any trade registrations, free. Once they’re checked, you get one link to send any customer.');
      track('Quote ask opened');
    }

    const form = $('#book-form'), pkg = $('#book-package'), status = form.querySelector('[data-form-status]'), submit = $('#book-submit');
    const back = $('[data-book-return]'), fields = $('[data-book-fields]'), again = $('[data-book-again]'), intro = $('[data-book-intro]');
    const openForm = () => { fields.hidden = false; intro.hidden = true; again.hidden = true; };
    const ref = (p.get('paid') || '').toUpperCase();
    // After paying: a clear confirmation, and the form put away so it doesn't invite paying twice (GJ-045, CJ-017).
    if (/^HS-[0-9A-F]{12}$/.test(ref)) {
      back.classList.add('is-clear');
      const title = document.createElement('p'); title.className = 'h4'; title.textContent = 'Booked and paid';
      const text = document.createElement('p'); text.textContent = 'Your booking reference is ' + ref + '. You’ll get a confirmation email shortly. Reply to it with your WhatsApp number and a few times that suit you, and we’ll confirm within one working day.';
      back.replaceChildren(title, text); back.hidden = false; fields.hidden = true; intro.hidden = true; again.hidden = false;
      track('Support package paid');
    } else if (p.has('cancelled')) {
      back.classList.add('is-ask'); back.textContent = 'Payment cancelled, and nothing was charged. You can try again below whenever you’re ready.'; back.hidden = false;
      openForm();
    } else if (location.hash === '#forms' || location.hash === '#book-form') {
      openForm();
    }
    document.querySelectorAll('[data-book-show]').forEach(b => b.addEventListener('click', () => { openForm(); $('#book-name').focus(); }));
    const byEmail = () => pkg.value === 'admin';
    const update = () => {
      const price = pkg.selectedOptions[0].dataset.price;
      form.querySelector('[data-book-total]').textContent = price;
      submit.textContent = byEmail() ? 'Send request by email' : 'Pay ' + price + ' securely';
      status.textContent = byEmail() ? 'Opens your email with your request ready to send. We agree the hours before anything is charged.' : '';
    };
    pkg.addEventListener('change', update);
    form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f && f.classList.contains('has-error') && e.target.checkValidity()) { f.classList.remove('has-error'); e.target.removeAttribute('aria-invalid'); } });
    document.querySelectorAll('[data-package]').forEach(b => b.addEventListener('click', () => {
      pkg.value = b.dataset.package; update(); openForm();
      form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      $('#book-name').focus({ preventScroll: true });
    }));
    update();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      // Each problem is shown beside its own field (chapter 35, CJ-058); the cursor goes to the first one.
      const MESSAGES = { 'book-name': 'Error: enter your name.', 'book-email': 'Error: enter an email address, like name@example.com.', 'book-about': 'Error: tell us a little more about what you’d like help with (at least 10 characters).' };
      let first = null;
      for (const f of ['book-name', 'book-email', 'book-about'].map(id => document.getElementById(id))) {
        const ok = f.checkValidity();
        f.closest('.field').classList.toggle('has-error', !ok);
        document.getElementById(f.id + '-error').textContent = ok ? '' : MESSAGES[f.id];
        if (ok) f.removeAttribute('aria-invalid'); else { f.setAttribute('aria-invalid', 'true'); first = first || f; }
      }
      status.textContent = '';
      if (first) { first.focus(); return; }
      const start = $('#book-start').checked;
      if (byEmail()) {
        const body = 'Name: ' + $('#book-name').value + '\\nEmail: ' + $('#book-email').value + '\\n\\n' + $('#book-about').value + (start ? '\\n\\nPlease start straight away.' : '');
        location.href = 'mailto:hello@hobwell.co.uk?subject=' + encodeURIComponent('Business support: Admin support') + '&body=' + encodeURIComponent(body);
        status.textContent = 'Your email app should open with your request. If it doesn’t, email hello@hobwell.co.uk.';
        return;
      }
      submit.disabled = true;
      status.textContent = 'Opening secure payment…';
      try {
        const res = await fetch('/api/support/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ package: pkg.value, name: $('#book-name').value, email: $('#book-email').value, about: $('#book-about').value, startNow: start }) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) { window.hobwellConversion && window.hobwellConversion('InitiateCheckout', { content_name: pkg.value }); location.href = data.url; return; }
        status.textContent = res.status === 429 ? 'Too many tries in a short time. Please wait a few minutes and try again.' : res.status === 403 ? (data.message || 'Please refresh the page and try again.') : res.status === 400 ? 'Please check your name, email and what you’d like help with, then try again.' : 'Payment couldn’t be opened just now, and nothing was charged. Please try again, or email hello@hobwell.co.uk.';
      } catch { status.textContent = 'You seem to be offline. Nothing was charged. Please try again.'; }
      submit.disabled = false;
    });
  })();
  </script>`
}

export async function tradesPage() {
  const founding = await foundingStatus(null, liveMode()).catch(() => null)
  // Real demand before asking anyone to join (K-011): the same live count as /jobs-waiting, shown only when above 0.
  const waiting = (await unmatchedDemand().catch(() => [])).reduce((sum, d) => sum + d.count, 0)
  const bands = Object.values(MATCH_FEE_BANDS)
  const feeRows = bands
    .map((b, i) => {
      const from = i === 0 ? null : bands[i - 1].upToPounds
      const range = Number.isFinite(b.upToPounds)
        ? from ? `£${from.toLocaleString('en-GB')} to £${b.upToPounds.toLocaleString('en-GB')}` : `Under £${b.upToPounds.toLocaleString('en-GB')}`
        : `£${from!.toLocaleString('en-GB')} or more`
      return `<tr><th scope="row">${range}</th><td class="num-cell">${pounds(b.pence)}</td></tr>`
    })
    .join('')
  const offer =
    founding && founding.placesLeft > 0
      ? // The count shows once a place is taken: "20 of 20 left" only says nobody has joined (R-024, R-029, Q-001).
        `<p class="offer"><strong>First ${FOUNDING_PLACES} businesses: no fee on your first ${FOUNDING_FREE_JOBS} jobs.</strong>${founding.placesLeft < FOUNDING_PLACES ? ` ${founding.placesLeft} of ${FOUNDING_PLACES} places left.` : ''}</p>`
      : ''

  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="arrival" role="status" data-arrival hidden></p>
          <h1 id="page-title" class="h1 h1--result">Get local jobs. Pay only when you’re chosen.</h1>
          <p class="lead">No membership, and no paying for leads that go nowhere. Homeowners who check you on Hobwell see your ID and insurance are checked.</p>
          ${offer}
          <div class="result-actions"><a class="btn btn-main" href="/sign-up?as=trade" data-join>Join Hobwell</a></div>
          <p class="small">Already joined? <a class="link" href="/sign-in?next=%2Ftrade">Sign in to your trade account</a> · <a class="link" href="/jobs-waiting">${waiting ? `${waiting} ${waiting === 1 ? 'job' : 'jobs'} waiting for a checked business` : 'Jobs waiting for a checked business'}</a></p>
        </div>
      </div>
    </section>

    <section id="fees" class="section" aria-labelledby="fee-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="fee-title" class="h2">What it costs</h2>
          <p>One fee, only when a homeowner chooses your quote. It’s set by your quote’s total:</p>
          <div class="table-wrap"><table class="data-table">
            <caption class="sr-only">Hobwell’s fee by quote total</caption>
            <thead><tr><th scope="col">Your quote</th><th scope="col" class="num-cell">Fee</th></tr></thead>
            <tbody>${feeRows}</tbody>
          </table></div>
          <!-- Business prices are usually read as excluding VAT. The card is charged exactly the table amount
               (lib/match-fees.ts), so say so (R-012; runs/2027-01-01-trades-review.md). -->
          <p>That’s the full amount you pay: nothing is added on top.</p>
          <p>For example, a £1,200 bathroom repair costs you £25. If the homeowner never gets in touch, tell us between 7 and 30 days after they choose you. We refund the fee in full, unless they tell us you’re in touch.</p>
          <form class="card stack gap-2" data-fee-calc novalidate>
            <div class="field">
              <label for="calc-total">Work out your fee: your quote’s total</label>
              <p id="calc-hint" class="hint">For example 1200 for a £1,200 quote.</p>
              <div class="money-input"><span aria-hidden="true">£</span><input id="calc-total" type="number" inputmode="decimal" min="0" max="100000" step="1" aria-describedby="calc-hint calc-result"></div>
            </div>
            <p id="calc-result" role="status" aria-live="polite">Enter a quote total to see the fee.</p>
          </form>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="never-title">
          <h3 id="never-title" class="h3">You never pay for</h3>
          <ul class="ticks ticks--done">
            <li>Joining, or a monthly membership</li>
            <li>Seeing jobs, or sending quotes</li>
            <li>Jobs a homeowner doesn’t choose you for</li>
            <li>Repeat work you book directly with customers you’ve already won</li>
          </ul>
        </aside>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="how-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="how-title" class="h2">How jobs reach you</h2>
          <ul class="ticks ticks--done">
            <li>Each job goes to up to 3 checked trades that cover the area and the work.</li>
            <li>The least busy go first, so work is shared fairly. Nobody can pay to be first.</li>
            <li>You see the job and the postcode area. The homeowner’s details come once they choose you.</li>
            <li>If a homeowner asks for you by name, you get the job to yourself for 2 days.</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="join-title">
      <div class="container stack gap-3">
        <h2 id="join-title" class="h2">Joining takes 3 steps</h2>
        <ol class="checks checks--three">
          <li class="step stack gap-1"><span class="num" aria-hidden="true">1</span><h3 class="h3">Tell us your work</h3><p>Your trades, the areas you cover and a phone number.</p></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">2</span><h3 class="h3">Show ID and insurance</h3><p>A person at Hobwell checks both before any job reaches you.</p></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">3</span><h3 class="h3">Add a card</h3><p>Nothing is charged until a homeowner chooses you.</p></li>
        </ol>
        <div class="route-after"><a class="btn btn-main" href="/sign-up?as=trade" data-join>Join Hobwell</a></div>
        <div class="grid top">
          <div class="span-8 stack gap-1">
            <h3 class="h3">Once you’re checked</h3>
            <p>You get a “Checked by Hobwell” badge for your website, quotes and email signature. You also get one link to send any customer, instead of emailing certificates each time. You can’t edit the facts on it: years trading comes from Companies House, and the checks are Hobwell’s own.</p>
            <form class="stack gap-2 tier-block" action="/check" method="get" role="search" aria-label="See your company check">
              <label for="own-check" class="h4">See what homeowners see about your company</label>
              <p id="own-check-hint" class="hint">Your company name or number, for example 01840419. Sole trader? Search your business phone number.</p>
              <div class="search"><input id="own-check" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="organization" spellcheck="false" aria-describedby="own-check-hint"><button class="btn btn-secondary" type="submit">See your check</button></div>
            </form>
          </div>
        </div>
      </div>
    </section>

    <!-- Questions before the paid business support: a trade deciding whether to join reads these first (P-090,
         R-009; runs/2027-01-01-trades-review.md). -->
    <section class="section section--short tint" aria-labelledby="faq-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="faq-title" class="h2">Questions trades ask</h2>
          <details class="qa-item"><summary>How many jobs will I get?</summary><p>It depends on your trades and the areas you cover. Each job goes to up to 3 checked trades, least busy first, so nobody can buy their way ahead. <a class="link" href="/jobs-waiting">See the jobs waiting for a checked business right now</a>.</p></details>
          <details class="qa-item"><summary>How is this different from paying for leads?</summary><p>Many sites charge a membership, or a fee for each lead or shortlist, whether you win the job or not. Hobwell charges only when the homeowner chooses your quote.</p></details>
          <details class="qa-item"><summary>Is there a monthly cost?</summary><p>No. There’s no membership. You only pay the fee in the table above, per job you win.</p></details>
          <details class="qa-item"><summary>Do I need to be a limited company?</summary><p>No. Sole traders can join with ID and insurance. If you are a company, homeowners can also check your official record.</p></details>
          <details class="qa-item"><summary>What do homeowners see about me?</summary><p>That Hobwell has checked your ID and insurance, and, if you’re a company, what Companies House shows.</p></details>
          <details class="qa-item"><summary>Which registrations do I need?</summary><p>Everyone needs photo ID and public liability insurance. Work that legally needs a registration only goes to trades we’ve checked for it: Gas Safe for gas, an electrical competent person scheme for notifiable electrical work, F-Gas for air conditioning and heat pumps, OFTEC for oil, HETAS for wood burners, and a waste carrier licence for taking waste away. If one expires, jobs needing it pause until it’s renewed.</p></details>
          <details class="qa-item"><summary>How do I get paid?</summary><p>The homeowner pays you directly, however you agree. Hobwell never holds the money for the job.</p></details>
          <details class="qa-item"><summary>Who owns the customer?</summary><p>You do. Once a homeowner has chosen you, rebook them directly whenever you like, with no fee.</p></details>
        </div>
      </div>
    </section>

    ${supportHtml()}`

  return shellPage({
    title: 'Get local jobs, pay only when chosen | Hobwell for trades',
    description: `No membership and no paying for leads. Hobwell charges one fee, from ${pounds(bands[0].pence)} to ${pounds(bands[bands.length - 1].pence)}, only when a homeowner chooses your quote.`,
    path: '/business',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'For trades' }],
    body,
    scripts: pageScript(bands.map(b => ({ upTo: Number.isFinite(b.upToPounds) ? b.upToPounds : null, fee: b.pence / 100 }))),
  })
}
