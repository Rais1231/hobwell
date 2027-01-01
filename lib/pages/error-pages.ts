import { shellPage } from '@/lib/pages/shell'

// Error pages, built from scratch (runs/2026-12-31-error-pages.md): GOV.UK's "page not found" and "service
// unavailable" patterns (Y-091, Y-092), chapter 15 (E-094: never a dead end) and chapter 16 (M-098: a 404 with a way
// forward). Nothing from the old error pages.

const search = `
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder">
            <label for="q">Check a builder</label>
            <div class="search">
              <input id="q" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" data-suggest-go data-suggest-status="q-status">
              <button class="btn btn-main" type="submit">Check this builder</button>
              <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
            </div>
            <p id="q-status" class="sr-only" role="status"></p>
          </form>`

const mainLinks = `
          <ul class="link-list">
            <li><a class="link" href="/">Hobwell home</a></li>
            <li><a class="link" href="/tools/quote-analyser">Check a quote</a></li>
            <li><a class="link" href="/guides">Guides to hiring a builder</a></li>
            <li><a class="link" href="/contact">Contact us</a></li>
          </ul>`

/** A missing page, or (with a company number) a number Companies House doesn't have (Y-089: say what was searched). */
export function notFoundPage(companyNumber?: string) {
  const intro = companyNumber
    ? `<p>Companies House has no company numbered ${companyNumber.replace(/[^A-Z0-9]/gi, '')}. Check the number on the quote or invoice: it’s 8 characters, like 01234567 or SC123456.</p>
            <p>Or search by the company’s name below.</p>`
    : `<p>If you typed the address, check it’s spelt correctly. If you pasted it, check you copied all of it.</p>
            <p>If you followed a link on Hobwell, <a class="link" href="/contact">tell us which one</a> so we can fix it.</p>`
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">${companyNumber ? 'No company with that number' : 'Page not found'}</h1>
            ${intro}
          </div>
          ${search}
          ${mainLinks}
        </div>
      </div>
    </section>`
  return shellPage({ title: 'Page not found | Hobwell', description: 'This page doesn’t exist.', path: '/404', noindex: true, body, scripts: '<script src="/hobwell/suggest.js" defer></script>' })
}

/** When Companies House can't be reached: say what happened, what to do now, and when to try again (Y-092). */
export function unavailablePage(number?: string) {
  const official = number
    ? `https://find-and-update.company-information.service.gov.uk/company/${encodeURIComponent(number)}`
    : 'https://find-and-update.company-information.service.gov.uk/'
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">We can’t reach Companies House right now</h1>
            <p>Their service isn’t answering, so we can’t show this check. Nothing is wrong with your search.</p>
            <p>Try again in a few minutes, or look the company up on Companies House directly.</p>
          </div>
          <div class="qc-actions">
            <button type="button" class="btn btn-main" data-retry>Try again</button>
            <a class="btn btn-secondary" href="${official}" target="_blank" rel="noopener noreferrer">Open Companies House<span class="sr-only"> (opens in a new tab)</span></a>
          </div>
          ${mainLinks}
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Companies House unavailable | Hobwell',
    description: 'Companies House isn’t answering right now.',
    path: '/check',
    noindex: true,
    body,
    scripts: `<script>document.querySelector('[data-retry]')?.addEventListener('click', () => location.reload());</script>`,
  })
}

/** Too many company checks from one connection in a short time (rate limit, 429). Says what happened, what to do,
 *  and when (Y-092); the wait matches the Retry-After the server sends (10 minutes). Found in testing, 1 Jan 2027:
 *  this used to fall back to the old page design. */
export function busyPage(number?: string) {
  const official = number
    ? `https://find-and-update.company-information.service.gov.uk/company/${encodeURIComponent(number)}`
    : 'https://find-and-update.company-information.service.gov.uk/'
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Too many checks in a short time</h1>
            <p>We’ve had a lot of company checks from this connection, so we’ve paused them for a moment. Nothing is wrong with your search.</p>
            <p>Please try again in 10 minutes, or look the company up on Companies House directly.</p>
          </div>
          <div class="qc-actions">
            <a class="btn btn-secondary" href="${official}" target="_blank" rel="noopener noreferrer">Open Companies House<span class="sr-only"> (opens in a new tab)</span></a>
          </div>
          ${mainLinks}
        </div>
      </div>
    </section>`
  return shellPage({ title: 'Too many checks | Hobwell', description: 'Too many company checks in a short time.', path: '/check', noindex: true, body })
}
