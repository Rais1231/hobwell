import { shellPage } from '@/lib/pages/shell'

// Doorstep callers, built from scratch (runs/2026-12-31-doorstep.md). Safety first (call 999), then what to do,
// then the report (ch 28 tool pages Y-017 to Y-022). Same behaviour as before: /api/doorstep (report, warnings) and
// /api/doorstep/alerts. Fairness rules read from lib/doorstep.ts (2 people, 14 days, 90 days, 3 areas, weekly).
// Facts: Citizens Advice (14-day cancellation over £42, cancellation form, up to 12 months more without one,
// consumer helpline), Action Fraud. Nothing from the old page's wording.

const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

// Keys must match OFFERS and TACTICS in lib/doorstep.ts.
const OFFERS: [string, string][] = [['roofing', 'Roof or chimney'], ['gutters', 'Gutters, fascias or soffits'], ['driveway', 'Driveway, patio or paving'], ['trees', 'Trees or garden'], ['urgent', 'Said I needed urgent repairs'], ['other', 'Something else']]
const TACTICS: [string, string][] = [['pushy', 'Pushed me to agree today'], ['cash', 'Asked for cash or money upfront'], ['nearby', 'Said they were working nearby'], ['official', 'Said they were from the council or a utility']]

const choice = (type: string, name: string, [value, label]: [string, string]) =>
  `<label class="choice"><input type="${type}" name="${name}" value="${value}">${label}</label>`

const script = `<script>
(() => {
  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DISTRICT = /^[A-Z]{1,2}\\d[A-Z\\d]?$/;
  const district = v => String(v || '').trim().toUpperCase().split(/\\s+/)[0];
  const warnings = (list, area) => list.length
    ? '<ul class="warn-list">' + list.map(w => '<li>' + esc(w.text) + '</li>').join('') + '</ul>'
    : '<p>No warnings for ' + esc(area) + ' right now. Still check any business before you pay.</p>';
  const fieldError = (wrap, message) => { const w = $(wrap); w.classList.toggle('has-error', !!message); w.querySelector('.error').textContent = message ? 'Error: ' + message : ''; };

  $('report-form').addEventListener('submit', async e => {
    e.preventDefault();
    const offer = document.querySelector('input[name=offer]:checked')?.value;
    const area = district($('report-district').value);
    fieldError('offer-field', offer ? '' : 'Choose what they were offering');
    fieldError('district-field', DISTRICT.test(area) ? '' : 'Enter the first part of your postcode, like HP13');
    if (!offer) return document.querySelector('input[name=offer]').focus();
    if (!DISTRICT.test(area)) return $('report-district').focus();
    const button = e.submitter || $('report-form').querySelector('button');
    button.disabled = true;
    $('report-status').textContent = '';
    const MESSAGES = { 'already-reported': 'You’ve already sent a report for this area today. Thank you.', 'rate-limited': 'You’ve sent a few reports today. Please try again tomorrow.', 'bot-detected': 'We couldn’t confirm you’re a person. Refresh the page and try again.' };
    try {
      const res = await fetch('/api/doorstep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ offer, district: area, tactics: [...document.querySelectorAll('input[name=tactics]:checked')].map(i => i.value), note: $('report-note').value }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { button.disabled = false; $('report-status').textContent = MESSAGES[data.error] || 'That didn’t send. Please try again.'; return; }
      $('report-form').hidden = true;
      $('done-warnings').innerHTML = data.warnings?.length ? warnings(data.warnings, area) : '';
      $('report-done').hidden = false;
      $('report-done').focus();
      $('area-district').value = area;
      $('alert-district').value = area;
    } catch {
      button.disabled = false;
      $('report-status').textContent = 'That didn’t send. Please try again.';
    }
  });

  const showArea = async area => {
    if (!DISTRICT.test(area)) { fieldError('area-field', 'Enter the first part of a postcode, like HP13'); return $('area-district').focus(); }
    fieldError('area-field', '');
    $('area-result').innerHTML = '<p>Looking…</p>';
    try {
      const res = await fetch('/api/doorstep?districts=' + encodeURIComponent(area));
      if (!res.ok) throw new Error();
      $('area-result').innerHTML = warnings((await res.json()).warnings || [], area);
    } catch { $('area-result').innerHTML = '<p>We couldn’t load warnings just now. Please try again.</p>'; }
  };
  $('area-form').addEventListener('submit', e => { e.preventDefault(); showArea(district($('area-district').value)); });
  const asked = district(new URLSearchParams(location.search).get('area'));
  if (DISTRICT.test(asked)) { $('area-district').value = asked; $('alert-district').value = asked; showArea(asked); }

  $('alert-form').addEventListener('submit', async e => {
    e.preventDefault();
    const area = district($('alert-district').value);
    const email = $('alert-email').value.trim();
    fieldError('alert-district-field', DISTRICT.test(area) ? '' : 'Enter the first part of your postcode, like HP13');
    fieldError('alert-email-field', /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ? '' : 'Enter an email address, like name@example.com');
    if (!DISTRICT.test(area)) return $('alert-district').focus();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return $('alert-email').focus();
    const button = e.submitter || $('alert-form').querySelector('button');
    button.disabled = true;
    try {
      const res = await fetch('/api/doorstep/alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, district: area }) });
      const data = await res.json().catch(() => ({}));
      $('alert-status').textContent = res.ok
        ? 'Nearly done. We’ve emailed ' + email + '. Open the link in it to turn on warnings for ' + area + '.'
        : data.error === 'too-many' ? 'You can get warnings for up to 3 areas.' : data.error === 'rate-limited' ? 'Please try again in a few minutes.' : 'That didn’t work. Please try again.';
    } catch { $('alert-status').textContent = 'That didn’t work. Please try again.'; }
    button.disabled = false;
  });
})();
</script>`

export function doorstepPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Someone at your door offering work?</h1>
            <p class="notice is-serious"><strong>Feel unsafe, or they won’t leave?</strong> Close the door and call 999.</p>
          </div>

          <section class="stack gap-2" aria-labelledby="d1">
            <h2 id="d1" class="h2">What to do</h2>
            <ul class="ticks">
              <li>Don’t agree to anything on the day. A good business will come back.</li>
              <li>Never pay cash upfront, or go to a cash machine with them.</li>
              <li>Ask for their full name and business address, then <a class="link" href="/check">check the business</a>.</li>
              <li>Get at least one other quote before you decide.</li>
            </ul>
          </section>

          <section class="stack gap-3" aria-labelledby="d2">
            <h2 id="d2" class="h2">Report a doorstep caller</h2>
            <p>It’s anonymous. If 2 people report the same kind of offer in an area within 14 days, a warning shows below for neighbours.</p>
            <form id="report-form" class="stack gap-3" novalidate>
              <fieldset id="offer-field" class="kind stack gap-1">
                <legend class="h3">What were they offering?</legend>
                <p class="error" role="alert"></p>
                ${OFFERS.map(o => choice('radio', 'offer', o)).join('')}
              </fieldset>
              <fieldset class="kind stack gap-1">
                <legend class="h3">Did they do any of these? <span class="hint">Optional</span></legend>
                ${TACTICS.map(t => choice('checkbox', 'tactics', t)).join('')}
              </fieldset>
              <div id="district-field" class="field">
                <label for="report-district">First part of your postcode</label>
                <p id="report-district-hint" class="hint">For example HP13. We never ask for your address.</p>
                <p class="error" role="alert"></p>
                <input id="report-district" name="district" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" aria-describedby="report-district-hint" class="input-short">
              </div>
              <div class="field">
                <label for="report-note">Anything else? <span class="hint">Optional</span></label>
                <p id="report-note-hint" class="hint">Don’t include names, phone numbers, company names or number plates. Only the Hobwell team reads this.</p>
                <textarea id="report-note" name="note" maxlength="500" aria-describedby="report-note-hint"></textarea>
              </div>
              <div><button type="submit" class="btn btn-main">Send report</button></div>
              <p id="report-status" role="status" class="small"></p>
            </form>
            <div id="report-done" class="notice is-clear stack gap-1" tabindex="-1" hidden>
              <p><strong>Thank you. Your report helps your neighbours.</strong></p>
              <div id="done-warnings"></div>
            </div>
          </section>

          <section class="stack gap-3" aria-labelledby="d3">
            <h2 id="d3" class="h2">Warnings near you</h2>
            <form id="area-form" class="stack gap-2" novalidate>
              <div id="area-field" class="field">
                <label for="area-district">First part of your postcode</label>
                <p class="error" role="alert"></p>
                <input id="area-district" name="area" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" class="input-short">
              </div>
              <div><button type="submit" class="btn btn-secondary">See warnings</button></div>
            </form>
            <div id="area-result" aria-live="polite"></div>
            <form id="alert-form" class="stack gap-2" novalidate>
              <h3 class="h3">Get an email if a warning appears</h3>
              <p class="small">At most once a week, for up to 3 areas. Every email has a link to stop.</p>
              <div id="alert-district-field" class="field">
                <label for="alert-district">First part of your postcode</label>
                <p class="error" role="alert"></p>
                <input id="alert-district" name="district" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" class="input-short">
              </div>
              <div id="alert-email-field" class="field">
                <label for="alert-email">Email address</label>
                <p class="error" role="alert"></p>
                <input id="alert-email" name="email" type="email" autocomplete="email" spellcheck="false">
              </div>
              <div><button type="submit" class="btn btn-secondary">Email me warnings</button></div>
              <p id="alert-status" role="status" class="small"></p>
            </form>
          </section>

          <section class="stack gap-2" aria-labelledby="d4">
            <h2 id="d4" class="h2">Agreed to something at your door?</h2>
            <p>You can usually cancel within 14 days if it cost more than £42. They must give you a cancellation form. If they didn’t, you may have up to 12 months more to cancel.</p>
            <p>Get help from the ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice consumer service')} on <a class="link" href="tel:08082231133">0808 223 1133</a>. They pass reports to Trading Standards.</p>
            <p>Lost money? Call your bank first, then ${ext('https://www.actionfraud.police.uk/', 'Action Fraud')} on <a class="link" href="tel:03001232040">0300 123 2040</a>. For anything that isn’t an emergency, call the police on 101.</p>
          </section>

          <section class="stack gap-2" aria-labelledby="d5">
            <h2 id="d5" class="h2">How reports work</h2>
            <ul class="ticks">
              <li>We never name a person or a business. Warnings describe what happened.</li>
              <li>The Hobwell team can remove reports that don’t look genuine.</li>
              <li>Reports are deleted after 90 days.</li>
              <li>Most people who knock are honest. A warning is a reason to check, not to panic.</li>
            </ul>
          </section>
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Someone at your door offering work? | Hobwell',
    description: 'What to do about a doorstep caller offering building or garden work, how to cancel, and an anonymous report that warns your neighbours.',
    path: '/doorstep',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Free tools', href: '/tools' }, { label: 'Doorstep callers' }],
    body,
    scripts: script,
  })
}
