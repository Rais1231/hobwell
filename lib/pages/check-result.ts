import { escapeHtml } from '@/lib/page-template'
import { niceName, type PublicReport } from '@/lib/check/public-report'
import { shellPage } from '@/lib/pages/shell'

// The company check result page on the new design, built from chapter 28 (Y-007 to Y-016) with chapters 22 (showing
// the record), 23 (fairness to the company), 29 (our business) and the homepage's components and word list.
// Rendered on the server in full, so it works without JavaScript and search engines read it (G-041, X-049).

const BADGE: Record<string, string> = { serious: 'is-serious', ask: 'is-ask', clear: 'is-clear', new: '' }
const WORD: Record<string, string> = { clear: 'Fine', ask: 'Ask first', serious: 'Serious' }
const ORDER: Record<string, number> = { serious: 0, ask: 1, clear: 2, none: 3 }

const longDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null

const e = escapeHtml

function rowsHtml(r: PublicReport) {
  const rows = r.scan
    .filter(s => s.result !== 'none')
    .sort((a, b) => ORDER[a.result] - ORDER[b.result])
    .map(s => `<div><dt>${e(s.label)}</dt><dd class="is-${s.result}">${e(WORD[s.result] ?? '')}<span class="row-note">${e(s.note)}</span></dd></div>`)
  // Hobwell's own check is a row too, so it reads as part of the same verdict (Y-013).
  rows.push(
    r.hobwellRecord
      ? `<div><dt>ID and insurance checked by Hobwell</dt><dd class="is-clear">Fine<span class="row-note"><a class="link" href="/r/${encodeURIComponent(r.hobwellRecord)}">See its checks</a></span></dd></div>`
      : `<div><dt>ID and insurance checked by Hobwell</dt><dd class="is-ask">Ask first<span class="row-note">Not checked yet: ask to see them</span></dd></div>`,
  )
  return `<dl class="rows result-rows">${rows.join('')}</dl>`
}

/** Filing history as a table: people look up years, so a table, not a chart (Few, D-004; D-031, D-081). */
function filingHtml(r: PublicReport) {
  const years = [...(r.record?.years ?? [])].sort((a, b) => b.madeUpTo.localeCompare(a.madeUpTo)).slice(0, 6)
  const due = longDate(r.record?.nextDue ?? r.sheet.nextAccountsDue)
  if (!years.length) {
    return `<p>No accounts filed yet${due ? `. The first are due by ${e(due)}` : ''}. That’s normal for a new company.</p>`
  }
  const body = years
    .map(y => `<tr><th scope="row">${e(longDate(y.madeUpTo) ?? y.madeUpTo)}</th><td>${e(longDate(y.filedOn) ?? y.filedOn)}</td><td class="num-cell">${y.daysAfterYearEnd}</td></tr>`)
    .join('')
  const limit = r.record?.usualLimitDays
  return `<div class="table-wrap"><table class="data-table">
      <caption class="sr-only">Accounts filed by ${e(niceName(r.name))}, newest first</caption>
      <thead><tr><th scope="col">Accounts up to</th><th scope="col">Filed on</th><th scope="col" class="num-cell">Days after year end</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    <p class="small">${limit ? `Private companies usually have ${limit} days to file. ` : ''}${due ? `Next accounts due by ${e(due)}. ` : ''}Earlier deadlines can be extended, so a long gap isn’t always late.</p>`
}

function questionsHtml(r: PublicReport) {
  if (!r.questions.length) return ''
  const items = r.questions.map(q => `<li>${e(q.text)}</li>`).join('')
  return `<section class="section section--short tint" aria-labelledby="ask-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="ask-title" class="h2">Questions to ask ${e(niceName(r.name))}</h2>
          <p>These fit what the record shows. Send them before you pay anything.</p>
          <ul class="ticks">${items}</ul>
          <button type="button" class="btn btn-secondary btn-sm" data-copy-questions>Copy these questions</button>
          <p class="hint" role="status" data-copy-status></p>
        </div>
      </div>
    </section>`
}

/** Registrations that apply to the trade, from the register's activity codes (O-051, O-052, Y-039). */
function registrationsHtml(r: PublicReport) {
  if (r.hobwellRecord || !r.trading) return ''
  const gas = r.sic.some(c => c.startsWith('4322'))
  const electrical = r.sic.some(c => c.startsWith('4321'))
  if (!gas && !electrical) return ''
  const items = [
    gas ? `<li>Gas work: the engineer must be on the <a class="link" href="https://www.gassaferegister.co.uk/" target="_blank" rel="noopener noreferrer">Gas Safe Register<span class="sr-only"> (opens in a new tab)</span></a>. Check the licence number on their card.</li>` : '',
    electrical ? `<li>Electrical work: look the business up on the <a class="link" href="https://www.electricalcompetentperson.co.uk/" target="_blank" rel="noopener noreferrer">electrical competent person register<span class="sr-only"> (opens in a new tab)</span></a> (NICEIC, NAPIT and others).</li>` : '',
  ].join('')
  return `<ul class="ticks registrations">${items}</ul>`
}

export function checkResultPage(r: PublicReport) {
  const name = niceName(r.name)
  const read = longDate(r.checkedAt)
  const year = r.sheet.incorporated?.slice(0, 4)
  const meta = [`Company ${r.number}`, r.status, year ? `Since ${year}` : null, r.sheet.office].filter(Boolean).map(x => e(String(x))).join(' · ')
  const badge = BADGE[r.band] ?? ''
  const shareText = `I checked ${name} on Hobwell before paying:`

  const body = `
    <section class="section section--short dark result-head" aria-labelledby="company-name">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">Company check${read ? `, read on ${e(read)}` : ''}</p>
          <h1 id="company-name" class="h1 h1--result">${e(name)}</h1>
          <p class="small on-dark">${meta}</p>
          <div class="verdict stack gap-1">
            <p><span class="badge ${badge}">${e(r.label)}</span></p>
            <p class="lead">${e(r.summary)}</p>
          </div>
          <div class="result-actions">
            <a class="btn btn-main" href="#watch">Watch this company</a>
            <button type="button" class="btn btn-secondary" data-share data-share-url="/check/${e(r.number)}" data-share-text="${e(shareText)}">Send to someone</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="record-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="record-title" class="h2">What the official record shows</h2>
          ${rowsHtml(r)}
          <p class="small">Source: <a class="link" href="${e(r.officialUrl)}" target="_blank" rel="noopener noreferrer">Companies House record<span class="sr-only"> (opens in a new tab)</span></a>, read on ${e(read ?? 'today')}. Hobwell is independent, not part of Companies House.</p>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="limits-title">
          <h2 id="limits-title" class="h3">What this check can’t tell you</h2>
          <p>The record shows how the company is run, not how good its work is. It doesn’t show insurance or qualifications.</p>
          ${registrationsHtml(r)}
          <a class="link link-block" href="/guides/questions-before-accepting-a-quote">What to ask a builder</a>
        </aside>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="filing-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="filing-title" class="h2">Does it file its accounts on time?</h2>
          ${filingHtml(r)}
          <a class="link link-block" href="${e(r.officialUrl)}/filing-history" target="_blank" rel="noopener noreferrer">Full filing history on Companies House<span class="sr-only"> (opens in a new tab)</span></a>
        </div>
      </div>
    </section>

    ${questionsHtml(r)}

    <section class="section" aria-labelledby="next-title">
      <div class="container grid top">
        <div class="section-head stack gap-2">
          <h2 id="next-title" class="h2">Check 4&nbsp;things before you pay a deposit</h2>
          <p>This was check 3. The others take a few minutes and are free.</p>
        </div>
        <ol class="checks">
          <li class="step stack gap-1" data-step="1"><span class="num" aria-hidden="true">1</span><h3 class="h3">The quote’s terms</h3><p>We flag a big deposit, a request for cash, missing VAT or no guarantee.</p><a class="link link-block" href="/tools/quote-analyser">Check a quote</a></li>
          <li class="step stack gap-1" data-step="2"><span class="num" aria-hidden="true">2</span><h3 class="h3">The price</h3><p>See typical UK prices for 56 common jobs.</p><a class="link link-block" href="/quote-check">Compare a price</a></li>
          <li class="step stack gap-1 is-done" data-step="3"><span class="num" aria-hidden="true">3</span><h3 class="h3">The company</h3><p class="done small">Done: ${e(name)}</p><p>Is it trading, are its accounts on time and has a director been banned?</p></li>
          <li class="step stack gap-1${r.hobwellRecord ? ' is-done' : ''}" data-step="4"><span class="num" aria-hidden="true">4</span><h3 class="h3">ID, insurance and registrations</h3>${r.hobwellRecord ? '<p class="done small">Done: checked by Hobwell</p>' : ''}<p>Ask to see them before you pay.</p><a class="link link-block" href="/guides/questions-before-accepting-a-quote">What to ask a builder</a></li>
        </ol>
        <div class="route-after stack gap-1">
          <p><strong>Paying by bank transfer?</strong> Check the account name matches ${e(name)} first. <a class="link" href="/guides/check-builder-bank-details-before-paying">How to check a builder’s bank details</a></p>
          <p><strong>Paying more than £100?</strong> A credit card gives you extra protection under Section 75 if the job goes wrong.</p>
        </div>
      </div>
    </section>

    <section id="watch" class="section section--short tint" aria-labelledby="watch-title">
      <div class="container grid">
        <form class="span-8 card stack gap-2 watch-form" data-number="${e(r.number)}" novalidate>
          <h2 id="watch-title" class="h3">Paid a deposit? Watch this company.</h2>
          <label for="watch-email">Your email address</label>
          <p id="watch-hint" class="hint">We’ll email you if its record changes, including any court petition to close it. Nothing else. <a class="link" href="/privacy">How we use your email</a>.</p>
          <div class="watch-row">
            <input id="watch-email" type="email" name="email" autocomplete="email" spellcheck="false" aria-describedby="watch-hint" required>
            <button class="btn btn-secondary" type="submit">Watch this company</button>
          </div>
          <p class="watch-status" role="status"></p>
        </form>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="more-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="more-title" class="h3">Something wrong, or is this your company?</h2>
          <ul class="link-list">
            <li><a class="link" href="/contact">Spotted a mistake? Tell us</a></li>
            <li><a class="link" href="/sign-up?as=trade">This is my company: get it checked free</a></li>
            <li><a class="link" href="/rules#checks-title">How Hobwell reads the record</a></li>
            <li><button type="button" class="plain link" data-print>Print this check</button></li>
          </ul>
        </div>
        <form class="span-8 stack gap-2" action="/check" method="get" role="search" aria-label="Check another builder">
          <h2 class="h3"><label for="q-more">Check another builder</label></h2>
          <div class="search">
            <input id="q-more" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false">
            <button class="btn btn-main" type="submit">Check this builder</button>
          </div>
        </form>
      </div>
    </section>`

  const scripts = `<script>
    (window.hbJourney = window.hbJourney || []).push(3${r.hobwellRecord ? ', 4' : ''});
    const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };
    track('Check page viewed');
    document.querySelector('[data-print]')?.addEventListener('click', () => print());
    document.querySelector('[data-share]')?.addEventListener('click', async ev => {
      const b = ev.currentTarget, url = location.origin + b.dataset.shareUrl, text = b.dataset.shareText;
      track('Check shared');
      if (navigator.share) { try { await navigator.share({ title: document.title, text, url }); } catch {} return; }
      window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
    });
    document.querySelector('[data-copy-questions]')?.addEventListener('click', async ev => {
      const items = [...ev.currentTarget.parentElement.querySelectorAll('.ticks li')].map(li => '- ' + li.textContent.trim());
      const status = document.querySelector('[data-copy-status]');
      try { await navigator.clipboard.writeText(items.join('\\n')); status.textContent = 'Copied. Paste them into your message to the builder.'; }
      catch { status.textContent = 'Couldn’t copy here. Select the questions and copy them instead.'; }
    });
    document.querySelector('.watch-form')?.addEventListener('submit', async ev => {
      ev.preventDefault();
      const form = ev.currentTarget, input = form.querySelector('input'), status = form.querySelector('.watch-status'), btn = form.querySelector('button');
      const email = input.value.trim();
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) { status.textContent = 'Error: enter an email address, like name@example.com.'; input.focus(); return; }
      btn.disabled = true; status.textContent = 'Sending…';
      try {
        const res = await fetch('/api/company-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number: form.dataset.number, email }) });
        if (res.ok) track('Watch requested');
        status.textContent = res.ok ? 'Check your email to confirm. We won’t send anything else until you do.' : res.status === 429 ? 'Too many tries from here. Please try again later.' : 'That didn’t work. Please try again.';
      } catch { status.textContent = 'That didn’t work. Please try again.'; }
      btn.disabled = false;
    });
  </script>`

  return shellPage({
    title: `${name}: company check | Hobwell`,
    description: `${name} (${r.number}): ${r.label.toLowerCase()}. What the Companies House record shows, read on ${read ?? 'today'}, and what to ask before you pay.`,
    path: `/check/${r.number}`,
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder', href: '/check' }, { label: name }],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://hobwell.co.uk/' },
          { '@type': 'ListItem', position: 2, name: 'Check a builder', item: 'https://hobwell.co.uk/check' },
          { '@type': 'ListItem', position: 3, name, item: `https://hobwell.co.uk/check/${r.number}` },
        ],
      },
    ],
    body,
    scripts,
  })
}
