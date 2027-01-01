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

const DISQ_SEARCH = 'https://find-and-update.company-information.service.gov.uk/search/disqualified-officers'
// What a flagged result means, answering what people search after a check ("accounts overdue companies house
// meaning", "confirmation statement overdue meaning", "company in liquidation owes me money", "disqualified director
// search"; Google UK, 31 Dec 2026), in plain words from Companies House and Insolvency Service guidance (P-017, Y-008).
const MEANING: Record<string, string> = {
  'Active on the register': 'Not active usually means it’s dissolved, in liquidation or being closed. A dissolved company no longer exists, so ask which company you’d really be paying.',
  'Accounts filed on time': 'Overdue accounts mean it’s late sending its yearly accounts to Companies House. That brings fines, and a company that keeps not filing can be struck off.',
  'Yearly statement on time': 'An overdue confirmation statement means it hasn’t confirmed its details for the year. If it stays overdue, the company can be struck off.',
  'No insolvency history': 'It has been through insolvency, such as liquidation. If a company in liquidation owes you money, you can claim as a creditor, but you may get little back.',
  'Not facing strike-off': 'Companies House plans to remove it from the register. If that happens, the company is dissolved and can’t finish your job.',
  'A working official address': 'Post to its official address is being returned, so official letters may not reach it.',
  'Steady leadership': 'Several directors changed this year. Ask who you’ll be dealing with.',
  'Directors not disqualified': `A director’s name matches someone banned from running companies. It may be someone else with the same name: <a class="link" href="${DISQ_SEARCH}" target="_blank" rel="noopener noreferrer">search the banned list<span class="sr-only"> (opens in a new tab)</span></a>.`,
  'Trading for 2 years or more': 'A new company has no track record yet. That’s not a problem on its own, but keep any deposit small.',
  'Pays suppliers within 60 days': 'Large companies must report how fast they pay suppliers. Slow payment can be a sign of cash trouble.',
}

function rowsHtml(r: PublicReport) {
  const rows = r.scan
    .filter(s => s.result !== 'none')
    .sort((a, b) => ORDER[a.result] - ORDER[b.result])
    .map(s => `<div><dt>${e(s.label)}</dt><dd class="is-${s.result}">${e(WORD[s.result] ?? '')}<span class="row-note">${e(s.note)}</span></dd>${s.result !== 'clear' && MEANING[s.label] ? `<dd class="row-meaning">${MEANING[s.label]}</dd>` : ''}</div>`)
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
    <p class="small">${limit ? `${limit === 182 ? 'Public companies (plc)' : 'Private companies'} usually have ${limit} days to file. ` : ''}${due ? `Next accounts due by ${e(due)}. ` : ''}Earlier deadlines can be extended, so a long gap isn’t always late.</p>`
}

const claimLink = (n: string) => `https://hobwell.co.uk/business?claim=${encodeURIComponent(n)}&asked=1&utm_source=homeowner&utm_medium=message`
const safeUrl = (href: string) => (/^https?:\/\//i.test(href) ? href : '#')

/** Questions, plus a message ready to send with them (old page feature kept: editable, with an optional invite line). */
function questionsHtml(r: PublicReport) {
  if (!r.questions.length) return ''
  const items = r.questions.map(q => `<li>${e(q.text)}${q.from ? `<span class="row-note">Because: ${e(q.from)}</span>` : ''}</li>`).join('')
  const invite = !r.hobwellRecord && !r.ceased
    ? `If it’s easier than sending certificates over, you can add your insurance and trade details to your free Hobwell page, and I’ll see they’ve been checked: ${claimLink(r.number)}&utm_campaign=company_check`
    : ''
  // The invite line is offered, not added: unticked, so the visitor's own message carries no Hobwell link unless they
  // choose it (Q-096, Q-017; runs/2027-01-01-company-review.md).
  const message = `Hi,\n\nBefore we go ahead, could you help me with a few questions?\n\n${r.questions.map(q => `• ${q.text}`).join('\n')}\n\nThanks very much.`
  return `<div class="stack gap-3 tier-block">
          <h3 id="ask-title" class="h3">Send them these questions</h3>
          <p>They fit what the record shows.</p>
          <ul class="ticks">${items}</ul>
          <div class="field stack gap-1">
            <label for="questions-message">Your message, ready to send</label>
            <textarea id="questions-message" rows="9" data-invite="${e(invite)}">${e(message)}</textarea>
          </div>
          ${invite ? `<label class="check-row"><input type="checkbox" id="questions-invite"> Invite them to show their insurance on Hobwell</label>` : ''}
          <div class="result-actions">
            <button type="button" class="btn btn-secondary" data-copy-message>Copy the message</button>
          </div>
          <p class="hint" role="status" data-copy-status></p>
        </div>`
}

/** The company has stopped trading: help its customers first (old page's "rescue" box). */
/** Calm next steps for someone who may already have paid a company with serious warning signs (Q-062, Q-063,
 *  O-018, O-046). Closed trade companies get rescueHtml instead. Facts: Action Fraud's contact page; the Payment
 *  Systems Regulator's APP scams page (banks first; most victims refunded within 5 business days); Citizens Advice. */
function alreadyPaidHtml(r: PublicReport) {
  if (r.band !== 'serious' || r.ceased) return ''
  const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`
  return `<div class="stack gap-3 tier-block">
            <h3 id="paid-title" class="h3">Already paid them?</h3>
            <ul class="ticks">
              <li>Paid by credit card for a job costing £100 to £30,000? Ask your card provider about a Section 75 claim. Paid by debit card? Ask about a chargeback.</li>
              <li>Paid by bank transfer and think it’s a scam? Tell your bank straight away. Most people tricked into a bank transfer now get their money back. ${ext('https://www.psr.org.uk/our-work/app-scams/', 'Payment Systems Regulator on bank transfer scams')}</li>
              <li>Report a scam to Action Fraud on <a class="link" href="tel:03001232040">0300 123 2040</a>, or ${ext('https://www.actionfraud.police.uk/', 'report it online')}.</li>
              <li>Free advice: Citizens Advice consumer helpline, <a class="link" href="tel:08082231133">0808 223 1133</a>.</li>
            </ul>
          </div>`
}

function rescueHtml(r: PublicReport) {
  if (!r.ceased) return ''
  return `<section class="section section--short" aria-labelledby="rescue-title">
      <div class="container grid">
        <div class="span-8 card card--warn stack gap-2">
          <p class="label">Status from Companies House</p>
          <h2 id="rescue-title" class="h2">Companies House shows this company ${e(r.ceased)}.</h2>
          <p>If you’re a customer with work unfinished or a deposit paid, these steps can help you get your money back and the job finished.</p>
          <ul class="ticks">
            <li>Paid by credit card for something costing £100 to £30,000? Ask your card provider about a Section 75 claim. Paid by debit card? Ask about a chargeback. <a class="link" href="https://www.citizensadvice.org.uk/consumer/" target="_blank" rel="noopener noreferrer">Citizens Advice can help<span class="sr-only"> (opens in a new tab)</span></a>.</li>
            <li>Check your paperwork for an insurance-backed guarantee or deposit protection. These can still pay out when a company stops trading.</li>
            <li>If an insolvency practitioner is named on the Companies House record, contact them to say what you’re owed, so you’re counted as a creditor.</li>
          </ul>
          <p><a class="btn btn-main" href="/brief">Post your unfinished job free</a></p>
          <p class="small">It goes to up to three checked local professionals whose companies are active.</p>
        </div>
      </div>
    </section>`
}

/** Key facts from the register (old "record sheet" and verdict facts, kept as one list). */
function sheetHtml(r: PublicReport) {
  const created = r.sheet.incorporated ? Date.parse(`${r.sheet.incorporated}T00:00:00Z`) : null
  // A closed company's age stops at its closing date, and it isn't "trading" any more.
  const closed = !r.trading && r.sheet.closed ? Date.parse(`${r.sheet.closed}T00:00:00Z`) : null
  const years = created ? Math.floor(((closed ?? Date.now()) - created) / (365.25 * 86400000)) : null
  const span = years === null ? '' : years < 1 ? 'under 1 year' : `${years} year${years === 1 ? '' : 's'}`
  const months = (d: number) => Math.round(d / 30.4)
  const rows: [string, string][] = [
    ['Incorporated', `${longDate(r.sheet.incorporated) ?? '—'}${span ? (closed ? ` (closed after ${span})` : r.trading ? ` (${span} trading)` : '') : ''}`],
    ...(closed ? [['Closed', longDate(r.sheet.closed) ?? '—'] as [string, string]] : []),
    ['Registered office area', r.sheet.office || '—'],
    ['Next accounts due', longDate(r.sheet.nextAccountsDue) ?? '—'],
    ['Next yearly statement due', longDate(r.sheet.nextStatementDue) ?? '—'],
  ]
  if (r.record?.typicalDays != null) rows.push(['Usually files its accounts', months(r.record.typicalDays) < 1 ? 'within a month of its year end' : `about ${months(r.record.typicalDays)} month${months(r.record.typicalDays) === 1 ? '' : 's'} after its year end`])
  const directors = `<div><dt>Current directors</dt><dd>${r.sheet.directors ? e(String(r.sheet.directors)) : 'None listed'}<a class="link link-block" href="${e(safeUrl(r.officialUrl))}/officers" target="_blank" rel="noopener noreferrer">Directors on Companies House<span class="sr-only"> (opens in a new tab)</span></a></dd></div>`
  return `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}${directors}</dl>`
}

/** Every signal with its reason and source (old page's grouped signals), behind one disclosure to keep the page calm. */
function signalsHtml(r: PublicReport) {
  const groups: [string, string][] = [['serious', 'Serious warning signs'], ['ask', 'Ask them about'], ['good', 'Good signs']]
  const html = groups
    .map(([sev, title]) => {
      const list = r.signals.filter(s => s.severity === sev)
      if (!list.length) return ''
      return `<h3 class="h3">${title}</h3><ul class="signal-list">${list
        .map(s => `<li><strong>${e(s.title)}</strong><span>${e(s.why)}</span><a class="link small" href="${e(safeUrl(s.source.href))}" target="_blank" rel="noopener noreferrer">${e(s.source.label)}<span class="sr-only"> (opens in a new tab)</span></a></li>`)
        .join('')}</ul>`
    })
    .join('')
  if (!html) return ''
  return `<details class="details"><summary>Every finding, with its source</summary><div class="stack gap-2">${html}</div></details>`
}

function statementHtml(r: PublicReport) {
  if (!r.statement) return ''
  return `<aside class="card stack gap-1" aria-labelledby="statement-title">
      <h3 id="statement-title" class="h4">The company says · received ${e(longDate(r.statement.received) ?? r.statement.received)}</h3>
      <p class="pre-line">${e(r.statement.text)}</p>
    </aside>`
}

function paymentHtml(r: PublicReport) {
  const p = r.payment
  if (!p) return ''
  return `<div class="stack gap-1">
      <h3 class="h4">How it pays its suppliers</h3>
      <p><strong>${p.avgDays ?? '—'}</strong> days on average${p.pctWithin30 !== null ? `. ${p.pctWithin30}% of invoices paid within 30 days` : ''}${p.pctLate !== null ? `. ${p.pctLate}% not paid within agreed terms` : ''}.</p>
      <a class="link small" href="${e(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">GOV.UK report for the period ending ${e(longDate(p.periodEnd) ?? p.periodEnd)}<span class="sr-only"> (opens in a new tab)</span></a>
    </div>`
}

/** Not on Hobwell yet and still trading: the customer asks the company to get checked (old page feature). */
function askToCheckHtml(r: PublicReport) {
  if (r.hobwellRecord || !r.trading) return ''
  const who = niceName(r.name)
  const message = `Hi, I’m ready to book you in. Once you’ve confirmed your insurance and company details on your free Hobwell page, I’ll send the deposit over. It only takes a few minutes: ${claimLink(r.number)}&utm_campaign=ask_to_verify`
  return `<div id="ask-section" class="stack gap-3 tier-block" data-number="${e(r.number)}">
          <h3 id="get-checked-title" class="h3">Ask them to get checked by Hobwell</h3>
          <p>One message from you. Once they add their ID and insurance and Hobwell checks them, this page shows it.</p>
          <div class="result-actions">
            <a class="btn btn-secondary" data-ask="whatsapp" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">Send on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a>
          </div>
          <details class="details"><summary>Other ways to send it</summary>
            <div class="stack gap-1">
              <p class="pre-line">${e(message)}</p>
              <ul class="link-list inline-links">
                <li><a class="link" data-ask="sms" href="sms:?&body=${encodeURIComponent(message)}">Send as a text</a></li>
                <li><a class="link" data-ask="email" href="mailto:?subject=${encodeURIComponent('Before I pay the deposit')}&body=${encodeURIComponent(message)}">Send by email</a></li>
                <li><button type="button" class="plain link" data-ask="copy" data-message="${e(message)}">Copy the message</button></li>
              </ul>
            </div>
          </details>
          <form class="stack gap-1" data-ask-alert novalidate>
            <label for="ask-alert-email">Tell me when they’re checked</label>
            <div class="watch-row">
              <input id="ask-alert-email" type="email" autocomplete="email" spellcheck="false">
              <button class="btn btn-secondary" type="submit">Email me</button>
            </div>
            <p class="hint" role="status" data-ask-status></p>
          </form>
        </div>`
}

/** Someone checking a trade company is usually weighing up a quote (old page's "compare" box), unless the
 *  "About this company" section already carries its own quotes link. */
function compareHtml(r: PublicReport) {
  if (!r.trade || r.ceased || /id="company-context"/.test(r.contextHtml ?? '')) return ''
  const service = ([[/^4322/, 'Plumbing'], [/^4321/, 'Electrical'], [/^4391/, 'Roofing & driveways'], [/^41|^43/, 'Building & extensions'], [/^8130/, 'Gardening & fencing']] as [RegExp, string][])
    .find(([re]) => r.sic.some(code => re.test(code)))?.[1]
  const href = `/brief?${new URLSearchParams({ ...(service ? { service } : {}), utm_source: 'hobwell', utm_medium: 'check', utm_campaign: 'compare' })}`
  return `<p><strong>Comparing quotes for this job?</strong> <a class="link" href="${e(href)}">Get up to 3 quotes from checked local trades</a>, free. Nobody can pay to be first.</p>`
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

/** What the route works out for search engines (title, description, robots, breadcrumbs, structured data). */
export type CheckResultSeo = {
  title: string
  description: string
  robots: string
  ogTitle: string
  image: string
  crumbs: { label: string; href?: string }[]
  jsonLd: unknown[]
}

/** The page's content and scripts, without the shell, so a slow check can be streamed in after the page outline. */
export function checkResultParts(r: PublicReport) {
  const name = niceName(r.name)
  const read = longDate(r.checkedAt)
  const year = r.sheet.incorporated?.slice(0, 4)
  const meta = [`Company ${r.number}`, r.status, year ? `Since ${year}` : null, r.sheet.office].filter(Boolean).map(x => e(String(x))).join(' · ')
  const badge = BADGE[r.band] ?? ''
  const shareText = `I checked ${name} on Hobwell before paying: ${r.label}.`
  const record = r.hobwellRecord && /^hw_[A-Za-z0-9_-]{16}$/.test(r.hobwellRecord) ? r.hobwellRecord : null
  const claimHref = record ? `/r/${encodeURIComponent(record)}` : `/sign-up?as=trade&claim=${encodeURIComponent(r.number)}`
  const correction = `mailto:hello@hobwell.co.uk?subject=${encodeURIComponent(`Correction request: company ${r.number}`)}&body=${encodeURIComponent(`Company: ${name} (${r.number})\nPage: https://hobwell.co.uk/check/${r.number}\n\nWhat looks wrong, and what it should say:\n\n`)}`

  const body = `
    <section class="section section--short dark result-head" aria-labelledby="company-name">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">Company check${read ? `, read on ${e(read)}` : ''}</p>
          <h1 id="company-name" class="h1 h1--result">${e(name)}</h1>
          <p class="small on-dark">${meta}</p>
          <p class="small on-dark">Public record from Companies House · ${record ? `<a class="link" href="/r/${encodeURIComponent(record)}">Checked by Hobwell: see its checks</a>` : 'Not checked by Hobwell yet'}</p>
          <div class="verdict stack gap-1">
            <p><span class="badge ${badge}">${e(r.label)}</span></p>
            <p class="lead">${e(r.summary)}</p>
          </div>
          <p class="small on-dark" data-checked-count hidden></p>
          <div class="result-actions">
            <a class="btn btn-main" href="#before-pay-title">What to do next</a>
            <button type="button" class="plain link" data-share data-share-url="/check/${e(r.number)}" data-share-text="${e(shareText)}">Send to someone</button>
            <button type="button" class="plain link" data-save aria-pressed="false">Save to your account</button>
          </div>
          <p class="small on-dark" role="status" data-save-status></p>
        </div>
        <aside class="span-4 offer stack gap-2 side facts-panel" aria-labelledby="facts-title">
          <h2 id="facts-title" class="h3">Key facts</h2>
          ${sheetHtml(r)}
        </aside>
      </div>
    </section>

    ${rescueHtml(r)}


    <section class="section" aria-labelledby="record-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="record-title" class="h2">What the official record shows</h2>
          ${rowsHtml(r)}
          ${signalsHtml(r)}
          <p class="small">Source: <a class="link" href="${e(safeUrl(r.officialUrl))}" target="_blank" rel="noopener noreferrer">Companies House record<span class="sr-only"> (opens in a new tab)</span></a>, read on ${e(read ?? 'today')}. Hobwell is independent, not part of Companies House.</p>
        </div>
        <aside class="span-4 card stack gap-3" aria-labelledby="limits-title">
          <h2 id="limits-title" class="h3">What this check can’t tell you</h2>
          <p>The record shows how the company is run, not how good its work is. It doesn’t show insurance or qualifications.</p>
          ${registrationsHtml(r)}
          <p>Adding VAT to the quote? <a class="link" href="https://www.tax.service.gov.uk/check-vat-number/enter-vat-details" target="_blank" rel="noopener noreferrer">Check their VAT number with HMRC<span class="sr-only"> (opens in a new tab)</span></a>.</p>
        </aside>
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

    <section class="section tint" aria-labelledby="before-pay-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="before-pay-title" class="h2">Before you pay ${e(name.split(/\s+/).length > 4 ? 'this company' : name)}</h2>
          ${questionsHtml(r)}
          <div class="stack gap-3 tier-block">
          <h3 id="pay-title" class="h3">The safest way to pay a deposit</h3>
          <ul class="ticks ticks--done">
            <li>Keep it small, for materials, and pay the rest in stages as the work is done.</li>
            <li>Job over £100? Put at least the deposit on a credit card. Section 75 can get your money back if the job goes wrong.</li>
            <li>By bank transfer, your bank checks the account name. It should match ${e(name)}. If it doesn’t, stop and call the builder on a number you already have.</li>
            <li>Get the price, start date and guarantee in writing first.</li>
          </ul>
          <p class="small">Source: <a class="link" href="https://www.citizensadvice.org.uk/consumer/" target="_blank" rel="noopener noreferrer">Citizens Advice<span class="sr-only"> (opens in a new tab)</span></a></p>
          ${r.ceased
            ? '<p><strong>Don’t pay a deposit</strong> to a company the register shows as closed, closing or insolvent.</p>'
            : r.band === 'clear' || r.band === 'new'
              ? '<p><strong>Next:</strong> got a quote from them? <a class="link" href="/tools/quote-analyser">Check its deposit, price and payment terms</a>.</p>'
              : r.questions.length ? '<p><strong>Next:</strong> <a class="link" href="#ask-title">send them the questions above</a> before you pay anything.</p>' : ''}
          ${compareHtml(r)}
          </div>
          ${alreadyPaidHtml(r)}
        </div>
        <aside class="span-4 card stack gap-2 side" aria-label="Keep an eye on this company">
          <form id="watch" class="stack gap-2 watch-form tier-block" data-number="${e(r.number)}" novalidate>
            <h3 id="watch-title" class="h3">Paid a deposit? Watch this company.</h3>
            <label for="watch-email">Your email address</label>
            <p id="watch-hint" class="hint">We’ll email you if its record changes, including any court petition to close it. Nothing else. <a class="link" href="/privacy">How we use your email</a>.</p>
            <div class="watch-row">
              <input id="watch-email" type="email" name="email" autocomplete="email" spellcheck="false" aria-describedby="watch-hint" required>
              <button class="btn btn-secondary" type="submit">Watch this company</button>
            </div>
            <p class="watch-status" role="status"></p>
          </form>
          <div class="stack gap-2 tier-block" data-remind data-number="${e(r.number)}" data-name="${e(niceName(r.name))}">
            <h3 id="remind-title" class="h3">Paying in stages? Add a reminder to check again.</h3>
            <p>It goes in your own calendar, with a link back to this check. Nothing is sent to us.</p>
            <div class="field stack gap-1">
              <label for="remind-date">Date of your next payment</label>
              <input id="remind-date" type="date" class="input-short-date">
            </div>
            <div class="result-actions">
              <a class="btn btn-secondary" data-remind-ics href="#remind-title">Add to my calendar</a>
              <a class="link link-tap" data-remind-google href="#remind-title" target="_blank" rel="noopener noreferrer">Google Calendar<span class="sr-only"> (opens in a new tab)</span></a>
            </div>
          </div>
        </aside>
        <!-- In the order the visitor needs them (P-090): questions, how to pay, keep an eye on it; then the optional
             invite and the feedback question (runs/2027-01-01-company-review.md). -->
        <div class="span-8 stack gap-3">
          ${askToCheckHtml(r)}
          <div class="stack gap-2 tier-block">
            <h3 id="useful-title" class="h4">Was this check useful?</h3>
            <div class="useful-row" role="group" aria-labelledby="useful-title">
              <button type="button" class="btn btn-secondary btn-sm" data-useful-answer="useful">Yes, it helped</button>
              <button type="button" class="btn btn-secondary btn-sm" data-useful-answer="unclear">Not sure what it means</button>
              <button type="button" class="btn btn-secondary btn-sm" data-useful-answer="missing">It didn’t answer my question</button>
            </div>
            <p class="hint" role="status" data-useful-status></p>
          </div>
          <form class="stack gap-2 tier-block" data-pmf hidden aria-labelledby="pmf-title">
            <h3 id="pmf-title" class="h4">One more: how would you feel if you could no longer use Hobwell?</h3>
            <fieldset class="stack gap-1">
              <legend class="sr-only">How would you feel if you could no longer use Hobwell?</legend>
              <label class="choice"><input type="radio" name="pmf" value="very"> Very disappointed</label>
              <label class="choice"><input type="radio" name="pmf" value="somewhat"> Somewhat disappointed</label>
              <label class="choice"><input type="radio" name="pmf" value="not"> Not disappointed</label>
            </fieldset>
            <div class="field stack gap-1">
              <label for="pmf-note">What’s the main thing Hobwell does for you? (optional)</label>
              <textarea id="pmf-note" name="note" rows="2" maxlength="300"></textarea>
            </div>
            <p><button type="submit" class="btn btn-secondary btn-sm">Send my answer</button></p>
            <p class="hint" role="status" data-pmf-status></p>
          </form>
        </div>
      </div>
    </section>

    <section class="section section--quiet" aria-labelledby="detail-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="detail-title" class="h3">More about ${e(name)}</h2>
          <div class="stack gap-3 tier-block">
            <h3 id="filing-title" class="h4">Are its accounts filed on time?</h3>
            ${filingHtml(r)}
            <a class="link link-block" href="${e(safeUrl(r.officialUrl))}/filing-history" target="_blank" rel="noopener noreferrer">Full filing history on Companies House<span class="sr-only"> (opens in a new tab)</span></a>
            ${paymentHtml(r)}
          </div>
          ${statementHtml(r)}
          ${r.contextHtml ? `<div class="legacy-context" aria-label="About this company">${r.contextHtml}</div>` : ''}
        </div>
        <aside class="span-4 card stack gap-2 side" aria-labelledby="more-title">
          <h3 id="more-title" class="h4">Share it, or put it right</h3>
          <ul class="link-list">
            <li><button type="button" class="plain link" data-share-picture>Share as a picture</button> <span class="small" role="status" data-picture-status></span></li>
            <li><a class="link" href="/verify/${e(encodeURIComponent(r.number))}">Signed check to show before you pay</a></li>
            <li><a class="link" href="${e(correction)}">Spotted a mistake? Tell us</a></li>
            ${!record && r.ceased ? '' : `<li><a class="link" href="${e(claimHref)}">${record ? 'See its Hobwell record' : 'This is my company: get it checked free'}</a></li>`}
            <li><a class="link" href="/rules#checks-title">How Hobwell reads the record</a></li>
            <li><button type="button" class="plain link" data-print>Print this check</button></li>
          </ul>
        </aside>
        <form class="span-8 stack gap-2" action="/check" method="get" role="search" aria-label="Check another builder">
          <h3 class="h4"><label for="q-more">Check another builder</label></h3>
          <div class="search">
            <input id="q-more" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false">
            <button class="btn btn-main" type="submit">Check this builder</button>
          </div>
        </form>
        <p class="span-8 small">Sources: Companies House, read ${e(read ?? 'today')}; GOV.UK payment practice reports; Food Standards Agency. Records update within a day.</p>
      </div>
    </section>`

  const scripts = `<script>
    (window.hbJourney = window.hbJourney || []).push(3${record ? ', 4' : ''});
    (() => {
    const NUMBER = ${JSON.stringify(r.number)}, NAME = ${JSON.stringify(name).replace(/</g, '\\u003c')}, TRADING = ${r.trading ? 'true' : 'false'};
    const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };
    const $ = s => document.querySelector(s);
    track('Company check viewed', { trading: TRADING });
    // Counts towards indexing companies people actually check (lib/check/demand.ts); nothing personal is sent.
    fetch('/api/check/seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ n: NUMBER, from: (() => { try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch { return ''; } })() }) })
      .then(res => (res.status === 200 ? res.json() : null))
      .then(d => { const n = Number(d && d.checked); if (!Number.isInteger(n) || n < 3) return; const el = $('[data-checked-count]'); el.textContent = 'Checked by ' + n.toLocaleString('en-GB') + ' people on Hobwell in the last 30 days'; el.hidden = false; })
      .catch(() => {});
    // "Check again before your next payment" (runs/2027-01-01-calendar-reminder.md): a reminder in the homeowner's own
    // calendar with a link back here. Nothing is stored; /api/calendar builds the file from the query.
    (() => {
      const box = $('[data-remind]');
      if (!box) return;
      const input = $('#remind-date');
      const iso = d => d.toISOString().slice(0, 10);
      const now = new Date();
      input.min = iso(now);
      input.max = iso(new Date(now.getTime() + 700 * 86400000));
      input.value = iso(new Date(now.getTime() + 14 * 86400000));
      const update = () => {
        const date = input.value && input.value >= input.min && input.value <= input.max ? input.value : input.min;
        const n = box.dataset.number, name = box.dataset.name, ymd = date.replace(/-/g, '');
        const link = 'https://hobwell.co.uk/check/' + n + '?utm_source=calendar&utm_medium=reminder';
        $('[data-remind-ics]').href = '/api/calendar?' + new URLSearchParams({ n, date, name });
        $('[data-remind-google]').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Check ' + name + ' again before paying', dates: ymd + 'T090000/' + ymd + 'T091500', details: 'Before your next payment, check the company’s official record is still clear: ' + link });
      };
      input.addEventListener('change', update);
      update();
      box.querySelectorAll('[data-remind-ics], [data-remind-google]').forEach(a => a.addEventListener('click', () => track('Reminder added', { how: a.hasAttribute('data-remind-ics') ? 'calendar' : 'google' })));
    })();
    // The product-market fit question (question 'pmf'): once per browser, only for people who found a check useful and
    // have done at least 2 of the 4 checks (the one journey store, hobwell:checks-done). Then an invite to talk to Rais.
    function offerPmf() {
      const form = $('[data-pmf]');
      if (!form) return;
      try {
        if (localStorage.getItem('hobwell:pmf-asked')) return;
        const done = Object.keys(JSON.parse(localStorage.getItem('hobwell:checks-done') || '{}')).length;
        if (done < 2) return;
      } catch { return; }
      form.hidden = false;
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const picked = form.querySelector('input[name=pmf]:checked');
        const status = $('[data-pmf-status]');
        if (!picked) { status.textContent = 'Error: choose one answer first.'; form.querySelector('input[name=pmf]').focus(); return; }
        form.querySelectorAll('input, textarea, button').forEach(x => { x.disabled = true; });
        try { localStorage.setItem('hobwell:pmf-asked', String(Date.now())); } catch {}
        track('Fit question answered', { answer: picked.value });
        try { await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'pmf', answer: picked.value, note: $('#pmf-note').value.trim() }) }); } catch {}
        status.innerHTML = 'Thank you. Rais, who started Hobwell, reads every answer. Got 10 minutes to tell him more? <a class="link" href="https://wa.me/447561453337?text=' + encodeURIComponent('Hi Rais, about Hobwell: ') + '" target="_blank" rel="noopener noreferrer">Message Rais on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a>';
      });
    }
    // "Was this check useful?" (lib/visitor-feedback.ts, question 'result-useful'): anonymous, one answer per visit.
    document.querySelectorAll('[data-useful-answer]').forEach(b => b.addEventListener('click', async () => {
      document.querySelectorAll('[data-useful-answer]').forEach(x => { x.disabled = true; });
      track('Check rated', { answer: b.dataset.usefulAnswer, where: 'result' });
      try { await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'result-useful', answer: b.dataset.usefulAnswer }) }); } catch {}
      $('[data-useful-status]').textContent = 'Thank you. It helps us make the check clearer.';
      if (b.dataset.usefulAnswer === 'useful') offerPmf();
    }));
    $('[data-print]')?.addEventListener('click', () => print());
    $('[data-share]')?.addEventListener('click', async ev => {
      const b = ev.currentTarget, url = location.origin + b.dataset.shareUrl, text = b.dataset.shareText;
      if (navigator.share) { try { await navigator.share({ title: document.title, text, url }); track('Company check shared', { how: 'share' }); } catch {} return; }
      track('Company check shared', { how: 'whatsapp' });
      window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url + '?utm_source=whatsapp&utm_medium=share'), '_blank', 'noopener');
    });
    $('[data-share-picture]')?.addEventListener('click', async ev => {
      const btn = ev.currentTarget, status = $('[data-picture-status]'), url = location.origin + '/check/' + NUMBER;
      btn.disabled = true; status.textContent = 'Making the picture…';
      try {
        const blob = await (await fetch(url + '/og')).blob();
        const file = new File([blob], 'hobwell-check-' + NUMBER + '.png', { type: 'image/png' });
        const text = NAME + ' on Hobwell’s company check. ' + url + '?utm_source=share-image&utm_medium=social';
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Company check', text }).catch(() => {}); status.textContent = ''; }
        else {
          const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
          document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          await navigator.clipboard?.writeText(text).catch(() => {});
          status.textContent = 'Saved, and the link copied.';
        }
        track('Company check shared', { how: 'picture' });
      } catch { status.textContent = 'That didn’t work. Try again.'; }
      btn.disabled = false;
    });
    // The message box: copy, and the optional invite line, keeping anything typed.
    const box = $('#questions-message'), invite = box?.dataset.invite;
    $('#questions-invite')?.addEventListener('change', ev => {
      if (!invite) return;
      const has = box.value.includes(invite);
      if (ev.target.checked && !has) box.value = box.value.replace(/\\n\\nThanks very much\\.$/, '\\n\\n' + invite + '\\n\\nThanks very much.');
      if (!ev.target.checked && has) box.value = box.value.replace('\\n\\n' + invite, '');
    });
    $('[data-copy-message]')?.addEventListener('click', async () => {
      const status = $('[data-copy-status]');
      try { await navigator.clipboard.writeText(box.value); status.textContent = 'Copied. Paste it into your message to the builder.'; track('Questions copied'); }
      catch { status.textContent = 'Couldn’t copy here. Select the message and copy it instead.'; }
    });
    // Ask them to get checked: counted once per person per company per day, never who or how (lib/company-asks.ts).
    const countAsk = via => { track('Ask to verify', { via }); fetch('/api/check/ask', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number: NUMBER }) }).catch(() => {}); };
    document.querySelectorAll('[data-ask]').forEach(el => el.addEventListener('click', async () => {
      const via = el.dataset.ask;
      if (via === 'copy') { try { await navigator.clipboard.writeText(el.dataset.message || ''); el.textContent = 'Copied'; } catch { el.textContent = 'Couldn’t copy: see the message below'; } }
      countAsk(via);
    }));
    const emailOk = v => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v);
    async function watch(form, input, status, okText) {
      const email = input.value.trim();
      if (!emailOk(email)) { status.textContent = 'Error: enter an email address, like name@example.com.'; input.focus(); return false; }
      const btn = form.querySelector('button'); btn.disabled = true; status.textContent = 'Sending…';
      try {
        const res = await fetch('/api/company-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number: NUMBER, email }) });
        const data = await res.json().catch(() => ({}));
        status.textContent = res.ok ? okText(email) : data.error === 'too-many' ? 'You’re already watching 10 companies, the most for one email.' : res.status === 429 ? 'Too many tries from here. Please try again later.' : 'That didn’t work. Please try again.';
        btn.disabled = false; return res.ok;
      } catch { status.textContent = 'That didn’t work. Check your connection and try again.'; btn.disabled = false; return false; }
    }
    $('[data-ask-alert]')?.addEventListener('submit', async ev => {
      ev.preventDefault();
      const form = ev.currentTarget;
      if (await watch(form, $('#ask-alert-email'), $('[data-ask-status]'), email => 'Nearly done: check your inbox for ' + email + ' and confirm, then we’ll email you when they’re checked.')) track('Ask to verify alert');
    });
    $('.watch-form')?.addEventListener('submit', async ev => {
      ev.preventDefault();
      const form = ev.currentTarget;
      if (await watch(form, form.querySelector('input'), form.querySelector('.watch-status'), () => 'Check your email to confirm. We won’t send anything else until you do.')) track('Watch requested');
    });
    // Save to your account (signed in), or sign in and come back to save (?save=1).
    (async () => {
      const btn = $('[data-save]'), status = $('[data-save-status]');
      if (!btn) return;
      const signIn = '/sign-in?next=' + encodeURIComponent('/check/' + NUMBER + '?save=1');
      let saved = false;
      const show = s => { saved = s; btn.setAttribute('aria-pressed', String(s)); btn.textContent = s ? 'Saved to your account' : 'Save to your account'; };
      const session = await (window.hobwellSession || fetch('/api/auth/get-session', { credentials: 'same-origin', cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => (d && d.user ? d : null)).catch(() => null));
      const save = async () => {
        btn.disabled = true;
        try {
          const res = await fetch('/api/account/saved', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number: NUMBER }) });
          if (res.status === 401) { location.href = signIn; return; }
          const data = await res.json(); if (!res.ok) throw new Error(data.error);
          show(true); status.innerHTML = 'Saved. <a class="link" href="/account">See your saved companies</a>';
        } catch (err) { status.textContent = err && err.message === 'too-many' ? 'You’ve saved the maximum of 200 companies. Remove some from your account first.' : 'That didn’t save. Please try again.'; }
        btn.disabled = false;
      };
      const unsave = async () => {
        btn.disabled = true;
        try {
          const res = await fetch('/api/account/saved?n=' + encodeURIComponent(NUMBER), { method: 'DELETE', credentials: 'same-origin' });
          if (res.status === 401) { location.href = signIn; return; }
          if (!res.ok) throw new Error();
          show(false); status.textContent = NAME + ' removed from your account.';
        } catch { status.textContent = 'That didn’t work. Please try again.'; }
        btn.disabled = false;
      };
      btn.addEventListener('click', () => { if (!session) { location.href = signIn; return; } saved ? unsave() : save(); });
      if (!session) return;
      try { const res = await fetch('/api/account/saved', { credentials: 'same-origin', cache: 'no-store' }); if (res.ok) { const d = await res.json(); show((d.items || []).some(i => i.number === NUMBER)); } } catch {}
      const params = new URLSearchParams(location.search);
      if (params.get('save') === '1') { history.replaceState(null, '', location.pathname); if (!saved) save(); }
    })();
    // Numbers the browser extension read on the builder's own page (?vat=, ?gas=).
    (() => {
      const params = new URLSearchParams(location.search);
      const vat = (params.get('vat') || '').replace(/\\D/g, ''), gas = (params.get('gas') || '').replace(/\\D/g, '');
      if (vat.length !== 9 && gas.length < 6) return;
      const section = $('#from-page'), list = $('[data-from-page-list]');
      const item = (text, link) => { const li = document.createElement('li'); li.textContent = text; if (link) { const a = Object.assign(document.createElement('a'), { href: link.href, target: '_blank', rel: 'noopener noreferrer', className: 'link', textContent: link.text }); li.append(' ', a); } list.append(li); section.hidden = false; };
      if (gas.length >= 6) item('Gas Safe number ' + gas + '. Hobwell hasn’t checked it: look it up on the official register, and ask to see the engineer’s Gas Safe ID card when they arrive.', { href: 'https://www.gassaferegister.co.uk/find-an-engineer-or-check-the-register/', text: 'Gas Safe Register' });
      if (vat.length === 9) fetch('/api/check/vat?n=' + vat + '&company=' + encodeURIComponent(NAME), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => item(d && d.text ? d.text.replace('on the quote', 'on their page') : 'VAT number ' + vat + '.')).catch(() => item('VAT number ' + vat + '.'));
    })();
    })();
  </script>`

  return { body, scripts }
}

export function checkResultPage(r: PublicReport, seo?: CheckResultSeo) {
  const name = niceName(r.name)
  const read = longDate(r.checkedAt)
  const { body, scripts } = checkResultParts(r)
  return shellPage({
    title: seo?.title ?? `${name}: company check | Hobwell`,
    description: seo?.description ?? `${name} (${r.number}): ${r.label.toLowerCase()}. What the Companies House record shows, read on ${read ?? 'today'}, and what to ask before you pay.`,
    path: `/check/${r.number}`,
    noindex: !seo,
    robots: seo?.robots,
    ogTitle: seo?.ogTitle,
    ogType: seo ? 'article' : undefined,
    image: seo?.image,
    imageAlt: seo?.ogTitle,
    crumbs: seo?.crumbs ?? [{ label: 'Home', href: '/' }, { label: 'Check a builder', href: '/check' }, { label: name }],
    jsonLd: seo?.jsonLd ?? [],
    body,
    scripts,
  })
}

/** The page outline shown at once when Companies House is slow; the check follows in the same response. */
export function checkResultLoadingHead(number: string) {
  const page = shellPage({
    title: `Company ${number}: company check | Hobwell`,
    description: 'Checking the official record.',
    path: `/check/${number}`,
    // Only people get this early version (crawlers always wait for the full page).
    robots: 'noindex, follow',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder', href: '/check' }, { label: `Company ${number}` }],
    body: `<section class="section section--short dark result-head" data-result-loading><div class="container grid"><div class="span-8 stack gap-2"><p class="label">Company check</p><h1 class="h1 h1--result">Company ${e(number)}</h1><p class="lead" role="status">Reading the record from Companies House…</p></div></div></section>`,
  })
  const split = page.indexOf('</main>')
  return { start: page.slice(0, split), end: page.slice(split) }
}
