import 'server-only'
import { COST_DETAILS } from '@/lib/cost-details'
import { escapeHtml as e, safeJson } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import { realPricesFor } from '@/lib/price-index'
import { checkFromParams, quoteJobs, type QuoteJob } from '@/lib/quote-check'
import { standardBriefs } from '@/lib/standard-briefs'

// /cost and /cost/<job> on the new design (runs/2027-01-01-cost-pages.md). Same data and features as the old
// lib/pages/cost.ts (kept for rollback): the range from public/hobwell/quote-jobs.js and its source, real prices
// once enough people have added them (lib/price-index.ts), the job's details (lib/cost-details.ts), the same London
// and urgent factors and questions as the price check (lib/quote-check.ts), the slider, WhatsApp forward, getting
// quotes, related jobs, and on /cost the job filter and quick price check. Evidence (Google UK suggestions): "how
// much does <job> cost (uk / london / on average / to install)", so the answer comes first, London beside it, and
// each section heading is the visitor's question (those headings are also the FAQ data). One page per job, never
// per area (no doorway pages); pages stay noindex (next.config.mjs).

// Matches the factors in lib/quote-check.ts.
const LONDON = 1.2
const URGENT = 1.5
const WHATSAPP = '447561453337'

const TRADES: Record<string, { label: string; service: string; local: string | null }> = {
  plumbing: { label: 'plumber', service: 'Plumbing', local: '/plumbers' },
  heating: { label: 'heating engineer', service: 'Heating', local: '/heating-engineers' },
  electrical: { label: 'electrician', service: 'Electrical', local: '/electricians' },
  handyman: { label: 'handyman', service: 'Handyman', local: '/handymen' },
  outside: { label: 'gardener or landscaper', service: 'Gardening & fencing', local: '/gardeners' },
  roofing: { label: 'roofer', service: 'Roofing & driveways', local: null },
  glazing: { label: 'glazier', service: 'Building & extensions', local: null },
}

const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
// London and urgent prices rounded to the nearest £5, exactly as the price check does (lib/quote-check.ts).
const adj = (n: number, factor: number) => Math.round((n * factor) / 5) * 5
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const plural = (label: string) => (label.endsWith('or landscaper') ? 'gardeners or landscapers' : label.endsWith('handyman') ? 'handymen' : `${label}s`)
const ext = (href: string, label: string) => `<a class="link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

export async function costJob(slug: string) {
  return (await quoteJobs()).find(j => j.slug === slug) ?? null
}

const section = (id: string, title: string, inner: string, tint = false) => `
    <section class="section section--short${tint ? ' tint' : ''}" aria-labelledby="${id}">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="${id}" class="h2">${title}</h2>
          ${inner}
        </div>
      </div>
    </section>`

/** "Is your quote fair?": slide to the price; the full check opens in the quote checker with the same job. */
function slider(job: QuoteJob) {
  const min = Math.max(1, Math.floor((job.low * 0.4) / 5) * 5)
  const max = Math.ceil((job.high * URGENT * LONDON * 1.4) / 5) * 5
  const start = Math.round((job.low + job.high) / 2 / 5) * 5
  return `
          <form id="cost-check" class="stack gap-3" action="/tools/quote-analyser#price-result" method="get">
            <input type="hidden" name="job" value="${e(job.slug)}">
            <div class="stack gap-1">
              <label for="cost-price-input" class="field-label">Your quote, including VAT</label>
              <div class="slider-row"><input id="cost-price-input" name="price" type="range" min="${min}" max="${max}" step="5" value="${start}" aria-describedby="cost-verdict"><output id="cost-price" for="cost-price-input" class="price">${gbp(start)}</output></div>
            </div>
            <div class="check-list">
              <label class="check-row"><input name="london" value="1" type="checkbox"> In London</label>
              <label class="check-row"><input name="urgent" value="1" type="checkbox"> Emergency or out of hours</label>
            </div>
            <p id="cost-verdict" class="notice" role="status" aria-live="polite"></p>
            <div><button type="submit" class="btn btn-secondary">Check this quote properly</button></div>
          </form>
          <p><a class="link link-tap" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Hobwell, can you check this quote for me? (${job.name})`)}" target="_blank" rel="noopener noreferrer">Forward the quote to Hobwell on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a></p>
          <script>
            (() => {
              const JOB = ${safeJson({ low: job.low, high: job.high, london: LONDON, urgent: URGENT })};
              const form = document.getElementById('cost-check');
              const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
              const update = () => {
                const price = Number(form.elements.price.value);
                const factor = (form.elements.london.checked ? JOB.london : 1) * (form.elements.urgent.checked ? JOB.urgent : 1);
                const low = Math.round((JOB.low * factor) / 5) * 5, high = Math.round((JOB.high * factor) / 5) * 5;
                document.getElementById('cost-price').textContent = gbp(price);
                // Where the price sits, not a verdict: the full check gives that, with its questions.
                document.getElementById('cost-verdict').textContent = price < low
                  ? gbp(price) + ' is below the typical range of ' + gbp(low) + ' to ' + gbp(high) + '. Check nothing’s been left out.'
                  : price > high
                    ? gbp(price) + ' is above the typical range of ' + gbp(low) + ' to ' + gbp(high) + '. Ask for it itemised.'
                    : gbp(price) + ' is within the typical range of ' + gbp(low) + ' to ' + gbp(high) + '.';
              };
              form.addEventListener('input', update);
              update();
            })();
          </script>`
}

export async function costPage(job: QuoteJob) {
  const [all, starters, real, check] = await Promise.all([
    quoteJobs(),
    standardBriefs(),
    realPricesFor(job.slug).catch(() => null),
    checkFromParams(new URLSearchParams({ job: job.slug, price: String(Math.round((job.low + job.high) / 2)) })),
  ])
  const trade = TRADES[job.trade] ?? { label: 'tradesperson', service: '', local: null }
  const detail = COST_DETAILS[job.slug] ?? null
  const name = job.name
  const starter = starters.find(s => s.job === name)
  const briefHref = starter ? `/brief?start=${encodeURIComponent(starter.slug)}` : trade.service ? `/brief?service=${encodeURIComponent(trade.service)}` : '/brief'
  const questions = check?.questions ?? []
  const related = all.filter(j => j.trade === job.trade && j.slug !== job.slug).slice(0, 6)
  const source = job.source ? new URL(job.source).hostname.replace(/^www\./, '') : null
  const range = `${gbp(job.low)} to ${gbp(job.high)}`
  const trades = plural(trade.label)

  // Each heading is a visitor's question; the same questions and answers are the page's FAQ data.
  const faqs: [string, string][] = [
    [`How much does it cost in the UK?`, `Typically ${range}, including VAT, for a normal daytime visit outside London.${real ? ` People who checked a real quote on Hobwell in the last year paid ${gbp(real.middleLow)} to ${gbp(real.middleHigh)} (the middle half of ${real.people} prices).` : ''}`],
    ['Does it cost more in London or in an emergency?', `Yes. In London, expect about ${Math.round((LONDON - 1) * 100)}% more (${gbp(adj(job.low, LONDON))} to ${gbp(adj(job.high, LONDON))}). Emergency or out-of-hours work usually costs about ${Math.round((URGENT - 1) * 100)}% more again.`],
    ...(detail ? ([['What’s included in the price?', `${detail.included} ${detail.time}`]] as [string, string][]) : []),
    ...(detail?.paperwork ? ([['What certificate or paperwork should I get?', detail.paperwork]] as [string, string][]) : []),
    ...(detail ? ([['Can I do it myself?', detail.diy]] as [string, string][]) : []),
    ['What should I ask before agreeing a price?', questions.slice(0, 4).join(' ') || 'Ask what’s included, how long the work is guaranteed for, and when payment is due.'],
    ['Who should do the work?', `Look for a ${trade.label} you can trust. Check the company on Companies House, ask to see their insurance and any trade registration, and compare at least 2 written quotes. On Hobwell, up to 3 ${trades} whose ID and insurance have been checked quote on the same written brief.`],
  ]

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">Typical UK cost · ${e(capitalise(trade.label))} job</p>
          <h1 id="page-title" class="h1 h1--result">${e(name)}</h1>
          <p class="cost-range h1--result">${range}</p>
          <p class="lead">The typical UK price including VAT, for a normal daytime visit outside London.</p>
          <dl class="figures">
            <div><dt>In London</dt><dd>${gbp(adj(job.low, LONDON))} to ${gbp(adj(job.high, LONDON))}</dd></div>
            <div><dt>Emergency or out of hours</dt><dd>${gbp(adj(job.low, URGENT))} to ${gbp(adj(job.high, URGENT))}</dd></div>
          </dl>
          ${real ? `<p class="notice is-clear">Real quotes checked on Hobwell in the last year: <strong>${gbp(real.middleLow)} to ${gbp(real.middleHigh)}</strong>, median ${gbp(real.median)}, from ${real.people} people.</p>` : ''}
          <p class="small">${source ? `Range from ${ext(job.source!, `${e(source)}’s published cost guide`)}. ` : 'From published UK trade price guides. '}<a class="link" href="/cost#method">Where our prices come from</a></p>
          <div class="qc-actions">
            <a class="btn btn-main" href="${e(briefHref)}">Get 3 checked quotes</a>
            ${trade.local ? `<a class="link link-tap" href="${trade.local}">Checked ${e(trades)} near you</a>` : ''}
          </div>
        </div>
      </div>
    </section>
${section('fair-title', 'Is your quote fair?', `<p>Slide to your price to see where it sits against the typical range.</p>${slider(job)}`, true)}
${detail ? section('included-title', 'What’s included in the price?', `<p>${e(detail.included)}</p><p>${e(detail.time)}</p>`) : ''}
${detail ? section('drivers-title', 'What pushes the price up?', `<ul class="bullets">${detail.drivers.map(d => `<li>${e(d)}</li>`).join('')}</ul>`) : ''}
${detail?.paperwork ? section('paperwork-title', 'What certificate or paperwork should I get?', `<p>${e(detail.paperwork)}</p>`) : ''}
${detail ? section('diy-title', 'Can I do it myself?', `<p>${e(detail.diy)}</p>`) : ''}
${section('ask-title', 'What should I ask before agreeing a price?', `<ul class="ticks">${(questions.length ? questions : ['Ask what’s included, how long the work is guaranteed for, and when payment is due.']).map(q => `<li>${e(q)}</li>`).join('')}</ul><p>Before you pay a deposit, <a class="link" href="/check">check the company on Companies House</a>.</p>`, true)}
${section('trust-title', 'Who should do the work?', `<p>${e(faqs[faqs.length - 1][1])}</p><div class="qc-actions"><a class="btn btn-secondary" href="${e(briefHref)}">Get 3 quotes</a><a class="link link-tap" href="/guides/how-to-check-a-builder-is-reputable">How to check a builder</a></div>`)}
${related.length ? section('related-title', `Other ${e(trade.label)} jobs`, `<ul class="link-list cost-list">${related.map(j => `<li><a class="link" href="/cost/${encodeURIComponent(j.slug)}">${e(j.name)}</a><span class="row-note">${gbp(j.low)} to ${gbp(j.high)}</span></li>`).join('')}</ul><p><a class="link link-tap" href="/cost">All job costs</a></p>`) : ''}`

  return shellPage({
    // Over 65 characters, drop "typically", then the range (W-048).
    title: [`${name} cost UK: typically ${range} | Hobwell`, `${name} cost UK: ${range} | Hobwell`, `${name} cost UK | Hobwell`].find(t => t.length <= 65) ?? `${name} cost UK | Hobwell`,
    description: `${name}: typically ${range} in the UK including VAT, more in London or an emergency. What’s included, the paperwork to expect, and a free check of your quote.`,
    path: `/cost/${job.slug}`,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Job costs', href: '/cost' }, { label: name }],
    body,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  })
}

export async function costIndexPage() {
  const all = await quoteJobs()
  const groups = Object.entries(TRADES)
    .map(([key, t]) => ({ key, t, jobs: all.filter(j => j.trade === key) }))
    .filter(g => g.jobs.length)
  const example = all.find(j => /boiler service/i.test(j.name)) ?? all[0]
  const exampleQuote = example ? Math.round((example.low + example.high) / 2 / 5) * 5 : 0

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">Typical UK costs</p>
          <h1 id="page-title" class="h1 h1--result">What common home jobs cost</h1>
          <p class="lead">Typical UK prices including VAT for ${all.length} jobs. Pick one to see what’s included and what to ask, or check a quote you’ve been given.</p>
          <div class="field">
            <label for="cost-search">Find a job</label>
            <p id="cost-search-hint" class="hint">For example boiler service or fence panel.</p>
            <input id="cost-search" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-describedby="cost-search-hint cost-count">
          </div>
          <p id="cost-count" class="small" role="status">${all.length} jobs across ${groups.length} trades</p>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="all-jobs-title">
      <div class="container stack gap-3">
        <h2 id="all-jobs-title" class="h2">Every job we price</h2>
        <div class="cost-groups">
          ${groups
            .map(
              g => `<section data-cost-group class="stack gap-2" aria-labelledby="group-${e(g.key)}">
            <h3 id="group-${e(g.key)}" class="h3">${e(capitalise(g.t.label))} jobs (${g.jobs.length})</h3>
            <ul class="link-list cost-list">${g.jobs.map(j => `<li data-cost-job="${e(j.name.toLowerCase())}"><a class="link" href="/cost/${encodeURIComponent(j.slug)}">${e(j.name)}</a><span class="row-note">${gbp(j.low)} to ${gbp(j.high)}</span></li>`).join('')}</ul>
          </section>`,
            )
            .join('')}
        </div>
        <p id="cost-empty" hidden>No job matches that yet. <a class="link" href="/brief">Describe it in your own words</a> and checked local businesses will quote.</p>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="quote-check-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="quote-check-title" class="h2">Already got a quote?</h2>
          <p>See if the price is fair against the typical range. Free, in a few seconds.</p>${example ? `<p>For example, a ${e(example.name.toLowerCase())} is typically ${gbp(example.low)} to ${gbp(example.high)}, so a quote of ${gbp(exampleQuote)} is within range.</p>` : ''}
          <form class="stack gap-3" action="/tools/quote-analyser#price-result" method="get">
            <div class="field">
              <label for="index-quote-job">The job</label>
              <select id="index-quote-job" name="job">${groups.map(g => `<optgroup label="${e(capitalise(g.t.label))} jobs">${g.jobs.map(j => `<option value="${e(j.slug)}"${j === example ? ' selected' : ''}>${e(j.name)}</option>`).join('')}</optgroup>`).join('')}</select>
            </div>
            <div class="field">
              <label for="index-quote-price">They quoted, in pounds</label>
              <p id="index-quote-hint" class="hint">For example 140.</p>
              <input id="index-quote-price" class="input-short" name="price" type="text" inputmode="numeric" pattern="[0-9£,. ]*" maxlength="9" required aria-describedby="index-quote-hint">
            </div>
            <div><button type="submit" class="btn btn-main">Check the price</button></div>
          </form>
        </div>
      </div>
    </section>

    <section id="method" class="section section--short" aria-labelledby="method-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="method-title" class="h2">Where the numbers come from</h2>
          <dl class="rows rows--long">
            <div><dt>From published guides</dt><dd>Each range comes from UK trade price guides and surveys. A job’s page names its source where there is one.</dd></div>
            <div><dt>A normal daytime visit</dt><dd>Prices include VAT, for a standard job in working hours, outside London.</dd></div>
            <div><dt>London and emergencies</dt><dd>London usually runs about ${Math.round((LONDON - 1) * 100)}% higher, and out-of-hours call-outs about ${Math.round((URGENT - 1) * 100)}% more.</dd></div>
            <div><dt>Real quotes</dt><dd>Once enough people have checked a real quote for a job, its page also shows what they were quoted.</dd></div>
          </dl>
        </div>
      </div>
    </section>`

  const scripts = `<script>
    (() => {
      const input = document.getElementById('cost-search');
      const count = document.getElementById('cost-count');
      const total = count.textContent;
      const items = [...document.querySelectorAll('[data-cost-job]')];
      const groups = [...document.querySelectorAll('[data-cost-group]')];
      input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        let shown = 0;
        for (const li of items) { const hit = !q || li.dataset.costJob.includes(q); li.hidden = !hit; if (hit) shown++; }
        for (const g of groups) g.hidden = !g.querySelector('[data-cost-job]:not([hidden])');
        document.getElementById('cost-empty').hidden = shown > 0;
        count.textContent = q ? shown + (shown === 1 ? ' job matches' : ' jobs match') : total;
      });
    })();
  </script>`

  return shellPage({
    title: 'What common home jobs cost: typical UK prices | Hobwell',
    description: 'Typical UK costs for common plumbing, heating, electrical and other home jobs, including VAT. Check a quote against the range and see what to ask.',
    path: '/cost',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Job costs' }],
    body,
    scripts,
  })
}
