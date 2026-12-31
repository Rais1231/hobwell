import { shellPage } from '@/lib/pages/shell'

// Error pages, built from scratch (runs/2026-12-31-error-pages.md). GOV.UK error page patterns and chapter 28:
// Y-091 page not found says it plainly and offers the search and the main links; Y-092 service down says what
// happened, what to do and when to try again. No apology filler, no jokes, no illustrations (Y-032).

const search = `
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder" novalidate>
            <div class="field">
              <label for="q">Looking for a builder? Enter their name, company number or phone number</label>
              <div class="search">
                <input id="q" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" data-suggest-go data-suggest-status="q-status">
                <button class="btn btn-main" type="submit">Check this builder</button>
                <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
              </div>
              <p id="q-status" class="sr-only" role="status"></p>
            </div>
          </form>`

const page = (title: string, inner: string, scripts = '') =>
  shellPage({
    title: `${title} | Hobwell`,
    description: title,
    path: '/',
    noindex: true,
    body: `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <h1 id="page-title" class="h1 h1--result">${title}</h1>
          ${inner}
        </div>
      </div>
    </section>`,
    scripts,
  })

export function notFoundPage() {
  return page(
    'Page not found',
    `<div class="stack gap-1">
            <p>If you typed the web address, check it’s correct.</p>
            <p>If you pasted it, check you copied the whole address.</p>
          </div>
          ${search}
          <ul class="link-list">
            <li><a class="link" href="/tools/quote-analyser">Check a quote</a></li>
            <li><a class="link" href="/guides">Guides</a></li>
            <li><a class="link" href="/help">Help</a></li>
          </ul>`,
    '<script src="/hobwell/suggest.js" defer></script>',
  )
}

export function unavailablePage() {
  return page(
    'Hobwell isn’t working right now',
    `<div class="stack gap-1">
            <p>Something has gone wrong on our side.</p>
            <p>Try again in a few minutes. If it keeps happening, email <a class="link" href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a>.</p>
          </div>
          <p>Need to check a company now? Search the official register at <a class="link" href="https://find-and-update.company-information.service.gov.uk/" target="_blank" rel="noopener noreferrer">Companies House<span class="sr-only"> (opens in a new tab)</span></a>.</p>
          <div><a class="btn btn-main" href="">Try again</a></div>`,
  )
}
