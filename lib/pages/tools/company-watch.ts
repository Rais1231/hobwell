import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// /tools/company-watch on the new design (runs/2026-12-31-tool-pages.md). Same form and endpoint
// (/api/company-alerts) as before. The list of what's watched comes from lib/company-alerts.ts, so it says exactly
// what the daily check looks for, including director changes, office moves and court petitions, which the old list
// left out.

const WATCHED = [
  'Liquidation, administration or receivership',
  'A proposal to strike the company off the register',
  'The company closing (dissolved)',
  'A court petition to close the company',
  'An insolvency history being added to its record',
  'Its accounts becoming overdue, and being filed again',
  'Directors joining or leaving',
  'Its registered office moving',
  'It becoming active again after any of these',
]

export function companyWatchPage(prefill: string) {
  const body = `
    ${toolHero('Free company alerts', 'Get an email if a company’s record changes', 'Paid a builder a deposit? Enter their company number and we check the official register every day. You get an email if something changes, such as insolvency or the company being closed.')}
    <section class="section section--short" aria-labelledby="watch-title">
      <div class="container grid top">
        <form id="watch-form" class="span-7 card stack gap-3" novalidate>
          <h2 id="watch-title" class="h2">Watch a company</h2>
          <div class="field">
            <label for="watch-number">Company number</label>
            <p id="watch-number-help" class="hint">8 characters, on their quote, invoice, website or emails. Don’t know it? <a class="link" href="/check">Search by name</a>.</p>
            <input id="watch-number" class="input-short" type="text" required maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escapeHtml(prefill)}" aria-describedby="watch-number-help">
          </div>
          <div class="field">
            <label for="watch-email">Your email</label>
            <input id="watch-email" type="email" required maxlength="254" autocomplete="email" spellcheck="false">
          </div>
          <div><button class="btn btn-main" type="submit">Watch this company</button></div>
          <p id="watch-status" class="hint" role="status"></p>
          <p class="small">We send one email to confirm, then only when something changes. Watch up to 10 companies. Every email has a link to stop, which deletes the alert. <a class="link" href="/privacy#company-alerts">How we use your email</a></p>
        </form>
        <aside class="span-5 stack gap-2" aria-labelledby="watch-what">
          <h2 id="watch-what" class="h3">What we watch for</h2>
          <ul class="ticks ticks--done">${WATCHED.map(w => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
          <p class="small">From the Companies House register and The Gazette, checked daily. If they hold your deposit, an early warning gives you time to ask for it back.</p>
        </aside>
      </div>
    </section>`

  const script = `<script>
    (() => {
      const form = document.getElementById('watch-form');
      const status = document.getElementById('watch-status');
      const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Refresh the page and try again.', 'not-found': 'That company number isn’t on Companies House. Check it and try again.', 'too-many': 'You’re already watching 10 companies with this email. Stop one from its alert email first.', 'rate-limited': 'Too many requests right now. Try again later.', 'bad-request': 'Check the company number and email address.' };
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const number = document.getElementById('watch-number').value.trim();
        const email = document.getElementById('watch-email').value.trim();
        if (!/^[A-Za-z0-9]{1,8}$/.test(number)) { status.textContent = 'Enter the company number: up to 8 letters and numbers.'; document.getElementById('watch-number').focus(); return; }
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter an email address, like name@example.com.'; document.getElementById('watch-email').focus(); return; }
        const button = form.querySelector('button[type=submit]');
        button.disabled = true;
        status.textContent = 'Checking Companies House…';
        try {
          const res = await fetch('/api/company-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number, email }) });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Try again.');
          const done = document.createElement('p');
          done.className = 'notice is-clear';
          done.textContent = 'Nearly done. We’ve emailed ' + email + ' a link to confirm the alert for ' + body.name + '. The link works for 7 days.';
          form.replaceChildren(done);
        } catch (error) { status.textContent = error.message; button.disabled = false; }
      });
    })();
  </script>`

  return newToolPage(
    {
      slug: 'company-watch',
      name: 'Company alerts',
      title: 'Free UK company alerts: insolvency, closure and director changes | Hobwell',
      description: 'Get an email if a UK company you’ve paid goes into insolvency, faces closure, falls behind with its accounts or changes its directors. Free, checked daily.',
    },
    body,
    script,
  )
}
