import 'server-only'
import { COST_DETAILS } from '@/lib/cost-details'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { cardHead, homeScale, label, spread, ui } from '@/lib/pages/ui'
import { realPricesFor } from '@/lib/price-index'
import { checkFromParams, quoteJobs, type QuoteJob } from '@/lib/quote-check'
import { standardBriefs } from '@/lib/standard-briefs'

// /cost and /cost/<job>: one page per job in the quote checker (public/hobwell/quote-jobs.js), answering "how much
// does X cost" with the same typical UK range, London and urgent adjustments and questions the checker uses, plus
// real prices once enough people have added them (lib/price-index.ts).
//
// One page per job, never per postcode: the range is national, so a page per area would be the same page with a
// place name swapped in, which search engines treat as doorway pages. Local intent is served by the town trade
// pages these link to.

// Matches the factors in lib/quote-check.ts.
const LONDON = 1.2
const URGENT = 1.5

const TRADES: Record<string, { label: string; service: string; local: string | null }> = {
  plumbing: { label: 'plumber', service: 'Plumbing', local: '/plumbers' },
  heating: { label: 'heating engineer', service: 'Heating', local: '/heating-engineers' },
  electrical: { label: 'electrician', service: 'Electrical', local: '/electricians' },
  handyman: { label: 'handyman', service: 'Handyman', local: '/handymen' },
  outside: { label: 'gardener or landscaper', service: 'Gardening & fencing', local: '/gardeners' },
  roofing: { label: 'roofer', service: 'Roofing & driveways', local: null },
  glazing: { label: 'glazier', service: 'Building & extensions', local: null },
}

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// Each job's opening photo: its trade's photo where there is one (shared with the trade pages), else the quote photo.
const PHOTOS: Record<string, [src: string, alt: string]> = {
  plumbing: ['/hobwell/img/trade-plumbers.webp', 'A Belfast sink with a brass mixer tap, the oak cabinet below open to show tidy copper pipework'],
  heating: ['/hobwell/img/trade-heating-engineers.webp', 'A white combi boiler on a sage green wall above neatly clipped copper pipes'],
  electrical: ['/hobwell/img/trade-electricians.webp', 'A brass light switch and new double socket on a sage green hallway wall, under a warm pendant light'],
  handyman: ['/hobwell/img/trade-handymen.webp', 'New oak floating shelves with books and ceramics, beside a rehung panel door and a canvas tool roll'],
  outside: ['/hobwell/img/trade-gardeners.webp', 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light'],
}
const QUOTE_PHOTO: [string, string] = ['/hobwell/img/cost.webp', 'A printed quote with pencil ticks on an oak kitchen table, beside a tape measure and a mug of tea']

export async function costJob(slug: string) {
  return (await quoteJobs()).find(j => j.slug === slug) ?? null
}

function slider(job: QuoteJob) {
  const min = Math.max(1, Math.floor((job.low * 0.4) / 5) * 5)
  const max = Math.ceil((job.high * URGENT * LONDON * 1.4) / 5) * 5
  const start = Math.round((job.low + job.high) / 2 / 5) * 5
  return `
      <section aria-labelledby="slider-title" class="${ui.card} p-6 sm:p-8">
        ${cardHead('Check your quote', 'Free')}
        <h2 id="slider-title" class="mt-5 ${ui.h3}">Where does your quote sit?</h2>
        <form id="cost-check" action="/quote-check" method="get" class="mt-5 flex flex-col gap-5">
          <input type="hidden" name="job" value="${escapeHtml(job.slug)}">
          <label class="flex flex-col gap-3 text-sm text-[#465245]">Your quote, including VAT
            <span class="flex items-center gap-5">
              <input name="price" type="range" min="${min}" max="${max}" step="5" value="${start}" class="w-full accent-[#244B3D]" aria-describedby="cost-verdict">
              <output id="cost-price" class="w-28 shrink-0 text-right font-['Plus_Jakarta_Sans'] text-3xl font-medium tracking-[-0.02em] text-[#263E34]">${gbp(start)}</output>
            </span>
          </label>
          <div class="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#263E34]">
            <label class="flex items-center gap-2"><input name="london" value="1" type="checkbox" class="h-4 w-4 accent-[#244B3D]">In London</label>
            <label class="flex items-center gap-2"><input name="urgent" value="1" type="checkbox" class="h-4 w-4 accent-[#244B3D]">Emergency or out of hours</label>
          </div>
          <p id="cost-verdict" aria-live="polite" class="rounded-2xl bg-[#F0F3E9] px-5 py-4 text-[15px] leading-relaxed text-[#263E34]"></p>
          <button type="submit" class="${ui.button} w-full justify-between">Check this quote properly${icon('arrow-right', 18)}</button>
        </form>
        <script>
          (() => {
            const JOB = ${safeJson({ low: job.low, high: job.high, london: LONDON, urgent: URGENT })};
            const form = document.getElementById('cost-check');
            const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
            const update = () => {
              const price = Number(form.elements.price.value);
              const factor = (form.elements.london.checked ? JOB.london : 1) * (form.elements.urgent.checked ? JOB.urgent : 1);
              const low = JOB.low * factor, high = JOB.high * factor;
              document.getElementById('cost-price').textContent = gbp(price);
              // Where the price sits, not a verdict: the full check (/quote-check) gives that, with its questions.
              document.getElementById('cost-verdict').textContent = price < low
                ? gbp(price) + ' is below the typical range of ' + gbp(low) + ' to ' + gbp(high) + '. Worth checking nothing’s been left out.'
                : price > high
                  ? gbp(price) + ' is above the typical range of ' + gbp(low) + ' to ' + gbp(high) + '. Ask for it itemised.'
                  : gbp(price) + ' is within the typical range of ' + gbp(low) + ' to ' + gbp(high) + '.';
            };
            form.addEventListener('input', update);
            update();
          })();
        </script>
      </section>`
}

/** A list of label/value or icon/text rows inside a card. */
const rows = (items: string[], iconName: string, iconClass: string) =>
  `<ul class="mt-4 flex flex-col">${items
    .map(d => `<li class="flex items-start gap-3 border-t border-[#EEF0E9] py-3.5 text-[15px] leading-relaxed text-[#263E34] first:border-t-0">${icon(iconName, 16, `mt-1 ${iconClass}`)}<span>${escapeHtml(d)}</span></li>`)
    .join('')}</ul>`

export async function costPage(origin: string, job: QuoteJob) {
  const [template, all, starters, real, check] = await Promise.all([
    loadTemplate('town'),
    quoteJobs(),
    standardBriefs(),
    realPricesFor(job.slug).catch(() => null),
    checkFromParams(new URLSearchParams({ job: job.slug, price: String(Math.round((job.low + job.high) / 2)) })),
  ])
  const trade = TRADES[job.trade] ?? { label: 'tradesperson', service: '', local: null }
  const detail = COST_DETAILS[job.slug] ?? null
  const path = `/cost/${job.slug}`
  const name = job.name
  const starter = starters.find(s => s.job === name)
  const briefHref = starter ? `/brief?start=${encodeURIComponent(starter.slug)}` : trade.service ? `/brief?service=${encodeURIComponent(trade.service)}` : '/brief'
  const questions = check?.questions ?? []
  const related = all.filter(j => j.trade === job.trade && j.slug !== job.slug).slice(0, 6)
  const source = job.source ? new URL(job.source).hostname.replace(/^www\./, '') : null
  const range = `${gbp(job.low)} to ${gbp(job.high)}`

  const faqs: [string, string][] = [
    [`${name}: how much does it cost in the UK?`, `Typically ${range}, including VAT, for a normal daytime visit outside London.${real ? ` People who checked a real quote on Hobwell in the last year paid ${gbp(real.middleLow)} to ${gbp(real.middleHigh)} (the middle half of ${real.people} prices).` : ''}`],
    ['Does it cost more in London or in an emergency?', `Yes. In London expect up to about ${Math.round((LONDON - 1) * 100)}% more (${gbp(job.low * LONDON)} to ${gbp(job.high * LONDON)}). Emergency or out-of-hours work usually costs about ${Math.round((URGENT - 1) * 100)}% more again.`],
    ...(detail ? ([[`What’s included in the price?`, `${detail.included} ${detail.time}`]] as [string, string][]) : []),
    ...(detail?.paperwork ? ([[`What certificate or paperwork should I get?`, detail.paperwork]] as [string, string][]) : []),
    ...(detail ? ([[`Can I do it myself?`, detail.diy]] as [string, string][]) : []),
    ['What should I ask before agreeing a price?', questions.slice(0, 4).join(' ') || 'Ask what’s included, how long the work is guaranteed for, and when payment is due.'],
    [`How do I find a ${trade.label} I can trust?`, `Check the company on Companies House, ask to see their insurance and any trade registration, and compare at least two written quotes. On Hobwell, up to three ${trade.label}s whose ID and insurance have been checked quote on the same written brief.`],
  ]
  const faqHtml = faqs
    .map(([q, a]) => `<div class="border-t border-[#EEF0E9] py-5 first:border-t-0 first:pt-0 last:pb-0"><h3 class="text-[15px] font-medium text-[#263E34]">${escapeHtml(q)}</h3><p class="mt-2 max-w-3xl ${ui.body}">${escapeHtml(a)}</p></div>`)
    .join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Job costs', href: '/cost' }, { name }])}
      <section class="grid gap-12 pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-center lg:gap-20 lg:pb-20 lg:pt-8">
        <div class="min-w-0">
          ${label(`Typical UK cost · ${capitalise(trade.label)} job`)}
          <h1 class="mt-6 max-w-2xl ${ui.h1}">${escapeHtml(name)}: how much it costs</h1>
          <p class="mt-3 text-[13px] text-[#465245]">Typical UK prices including VAT. <a href="/how-we-check#prices" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">How we check our prices</a></p>
          <p class="mt-8 font-['Plus_Jakarta_Sans'] text-5xl font-medium tracking-[-0.03em] text-[#244B3D] sm:text-6xl">${range}</p>
          <p class="mt-4 max-w-xl ${ui.body}">The typical UK price including VAT, for a normal daytime visit outside London. ${source ? `Range from <a href="${escapeHtml(job.source!)}" rel="noopener" class="${ui.link}">${escapeHtml(source)}</a>’s published cost guide.` : 'From published UK trade price guides.'}</p>
          ${
            real
              ? `<p class="mt-6 flex max-w-xl items-start gap-3 rounded-2xl bg-[#F0F3E9] px-5 py-4 text-[15px] leading-relaxed text-[#263E34]">${icon('users', 16, 'mt-1 text-[#244B3D]')}<span>Real quotes checked on Hobwell in the last year: <strong class="font-medium">${gbp(real.middleLow)} to ${gbp(real.middleHigh)}</strong>, median ${gbp(real.median)}, from ${real.people} people.</span></p>`
              : ''
          }
          <div class="mt-8 flex flex-wrap items-center gap-3">
            <a href="${briefHref}" class="${ui.button}">Get 3 quotes from checked ${escapeHtml(trade.label)}s${icon('arrow-right', 16)}</a>
            ${trade.local ? `<a href="${trade.local}" class="${ui.quiet}">Find one near you</a>` : ''}
          </div>
          <div class="mt-6 flex max-w-xl flex-col gap-3 border-t border-[#DDE2D5] pt-5">
            <p class="text-[15px] font-medium text-[#263E34]">Already got a quote for this job? Check it before you pay.</p>
            <p class="${ui.body}">Slide to your price <span class="lg:hidden">below</span><span class="hidden lg:inline">on the right</span> to see where it sits, or forward the quote and we’ll check the price and the company.</p>
            <a href="https://wa.me/447561453337?text=${encodeURIComponent(`Hi Hobwell, can you check this quote for me? (${name})`)}" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 w-fit items-center gap-2.5 rounded-full border border-[#C9D2B8] bg-[#FFFFFF] py-2 pl-2 pr-4 text-sm text-[#263E34] transition hover:border-[#244B3D] hover:bg-[#F0F3E9]"><span aria-hidden="true" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#244B3D] text-[#FFFFFF]">${icon('message-circle', 15)}</span><span>Forward it to Hobwell on WhatsApp</span><span class="sr-only">(opens WhatsApp)</span></a>
          </div>
        </div>
        ${spread({ src: (PHOTOS[job.trade] ?? QUOTE_PHOTO)[0], alt: (PHOTOS[job.trade] ?? QUOTE_PHOTO)[1], tag: 'Know the fair price.', badge: `${capitalise(trade.label)} job`, caption: 'Typical UK price, including VAT.', captionRight: range, card: slider(job) })}
      </section>

      <div class="grid gap-6 pb-16">
      ${
        detail
          ? `<section aria-labelledby="included-title" class="grid gap-6 lg:grid-cols-2">
        <div class="${ui.card} flex flex-col gap-6 p-6 sm:p-8">
          <div>
            ${cardHead('What you’re paying for')}
            <h2 id="included-title" class="mt-5 ${ui.h3}">What’s usually included</h2>
            <p class="mt-3 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(detail.included)}</p>
            <p class="mt-4 flex items-start gap-3 ${ui.body}">${icon('clock', 16, 'mt-1 text-[#929E73]')}<span>${escapeHtml(detail.time)}</span></p>
          </div>
          ${detail.paperwork ? `<div class="rounded-2xl bg-[#F0F3E9] p-5"><h3 class="flex items-center gap-2 text-[15px] font-medium text-[#263E34]">${icon('file-check-2', 16, 'text-[#244B3D]')}Paperwork and the rules</h3><p class="mt-2 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(detail.paperwork)}</p></div>` : ''}
        </div>
        <div class="${ui.card} flex flex-col gap-6 p-6 sm:p-8">
          <div>
            ${cardHead('What changes the price')}
            <h2 class="mt-5 ${ui.h3}">What pushes the price up</h2>
            ${rows(detail.drivers, 'trending-up', 'text-[#929E73]')}
          </div>
          <div class="rounded-2xl bg-[#F0F3E9] p-5">
            <h3 class="text-[15px] font-medium text-[#263E34]">Can you do it yourself?</h3>
            <p class="mt-2 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(detail.diy)}</p>
          </div>
        </div>
      </section>`
          : ''
      }

      <section aria-labelledby="ask-title" class="grid gap-6 lg:grid-cols-2">
        <div class="${ui.card} p-6 sm:p-8">
          ${cardHead('Before you agree')}
          <h2 id="ask-title" class="mt-5 ${ui.h3}">Questions to ask before you agree</h2>
          ${rows(questions, 'check', 'text-[#244B3D]')}
        </div>
        <div class="${ui.card} p-6 sm:p-8">
          ${cardHead('Where and when', 'Incl. VAT')}
          <h2 class="mt-5 ${ui.h3}">London and emergencies</h2>
          <dl class="mt-4 flex flex-col">
            ${[
              ['Normal visit, outside London', range],
              ['London', `${gbp(job.low * LONDON)} to ${gbp(job.high * LONDON)}`],
              ['Emergency or out of hours', `${gbp(job.low * URGENT)} to ${gbp(job.high * URGENT)}`],
            ]
              .map(([k, v]) => `<div class="flex items-baseline justify-between gap-4 border-t border-[#EEF0E9] py-3.5 first:border-t-0"><dt class="text-[15px] text-[#465245]">${k}</dt><dd class="font-['Plus_Jakarta_Sans'] text-lg font-medium text-[#263E34]">${v}</dd></div>`)
              .join('')}
          </dl>
          <p class="mt-4 ${ui.body}">Before you pay a deposit, <a href="/check" class="${ui.link}">check the company</a> on Companies House.</p>
        </div>
      </section>

      <section aria-labelledby="faq-title" class="${ui.card} grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-14">
        <div>
          ${label('Good to know')}
          <h2 id="faq-title" class="mt-4 ${ui.h2}">Common questions</h2>
        </div>
        <div>${faqHtml}</div>
      </section>

      ${
        related.length
          ? `<nav aria-labelledby="related-title" class="${ui.card} p-6 sm:p-8">
        ${cardHead(`Other ${trade.label} jobs`, `${related.length} more`)}
        <h2 id="related-title" class="sr-only">Other ${escapeHtml(trade.label)} jobs</h2>
        <ul class="mt-2 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">${related.map(j => `<li class="${ui.rowItem} sm:[&:nth-child(-n+2)]:border-t-0 lg:[&:nth-child(-n+3)]:border-t-0"><a href="/cost/${encodeURIComponent(j.slug)}" class="${ui.row}"><span class="${ui.rowLink}">${escapeHtml(j.name)}</span><span class="shrink-0 text-sm tabular-nums text-[#465245]">${gbp(j.low)}–${gbp(j.high)}</span></a></li>`).join('')}</ul>
        <p class="mt-5 text-sm"><a href="/cost" class="${ui.link}">All job costs</a></p>
      </nav>`
          : ''
      }
      </div>`

  return homeScale(renderPage(
    template,
    {
      title: `${name} cost UK: typically ${range} — Hobwell`,
      description: `${name}: typically ${range} in the UK including VAT, more in London or an emergency. What’s included, the paperwork to expect, and a free check of your quote.`,
      url: `${origin}${path}`,
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'Job costs', path: '/cost' }, { name, path }]),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  ))
}

/** The index's example card: one real job's typical range drawn as a bar, with an example quote marked on it. */
function exampleCard(job: QuoteJob | undefined) {
  if (!job) return ''
  const top = job.high * 1.6
  const pct = (n: number) => `${Math.max(0, Math.min(100, (n / top) * 100)).toFixed(1)}%`
  const quote = Math.round((job.low + job.high) / 2 / 5) * 5
  return `
        <aside aria-label="An example price check" class="${ui.card} p-6 sm:p-8">
          ${cardHead('An example price check', job.name.length > 24 ? '' : job.name)}
          <p class="mt-6 text-sm text-[#465245]">${escapeHtml(job.name)}, typical UK range</p>
          <p class="mt-1 font-['Plus_Jakarta_Sans'] text-4xl font-medium tracking-[-0.03em] text-[#263E34]">${gbp(job.low)}–${gbp(job.high)}</p>
          <div class="relative mt-8 h-2.5 rounded-full bg-[#EEF0E9]" aria-hidden="true">
            <span class="absolute inset-y-0 rounded-full bg-[#C9D2B8]" style="left:${pct(job.low)};width:calc(${pct(job.high)} - ${pct(job.low)})"></span>
            <span class="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#FFFFFF] bg-[#244B3D] shadow" style="left:${pct(quote)}"></span>
          </div>
          <div class="mt-3 flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#6A7566]" aria-hidden="true"><span>Low</span><span>Typical</span><span>High</span></div>
          <p class="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-[#F0F3E9] px-5 py-4 text-[15px] text-[#263E34]"><span>A quote of ${gbp(quote)}</span><span class="font-medium text-[#244B3D]">Within range</span></p>
          <a href="/quote-check" class="mt-6 ${ui.button} w-full justify-between">Check a quote you’ve been given${icon('arrow-right', 18)}</a>
        </aside>`
}

const H2 = "font-['Plus_Jakarta_Sans'] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[#263E34] sm:text-[2.5rem]"

export async function costIndexPage(origin: string) {
  const [template, all] = await Promise.all([loadTemplate('town'), quoteJobs()])
  const groups = Object.entries(TRADES)
    .map(([key, t]) => ({ key, t, jobs: all.filter(j => j.trade === key) }))
    .filter(g => g.jobs.length)
  const example = all.find(j => /boiler service/i.test(j.name)) ?? all[0]
  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Job costs' }])}
      <section class="grid gap-10 pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-center lg:gap-20 lg:pb-20 lg:pt-8">
        <div class="min-w-0">
          ${label('Typical UK costs')}
          <h1 class="mt-6 max-w-xl font-['Plus_Jakarta_Sans'] text-5xl font-medium leading-[1.02] tracking-[-0.03em] text-balance text-[#263E34] sm:text-6xl lg:text-[4rem]">What common home jobs cost.</h1>
          <p class="mt-6 max-w-xl ${ui.lead}">Typical UK prices including VAT, from <a href="/how-we-check#prices" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">published trade price guides</a>. Pick a job to see what’s included and what to ask, or check a quote you’ve been given.</p>
          <div class="mt-9 max-w-lg">
            <label for="cost-search" class="mb-3 block text-[13px] text-[#465245]">Find a job</label>
            <div class="flex items-center gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-3.5 shadow-[0_18px_40px_-24px_rgba(35,62,50,0.35)] transition focus-within:border-[#929E73] focus-within:ring-4 focus-within:ring-[#DDE2D5]/60">
              ${icon('search', 18, 'text-[#6F7C53]')}
              <input id="cost-search" type="search" autocomplete="off" placeholder="e.g. boiler service, fence panel" aria-describedby="cost-count" class="w-0 min-w-0 flex-1 bg-transparent text-[15px] text-[#263E34] outline-none placeholder:text-[#6A7566]">
            </div>
            <p id="cost-count" aria-live="polite" class="mt-3 text-[13px] text-[#465245]">${all.length} jobs across ${groups.length} trades</p>
          </div>
        </div>
        ${spread({ src: QUOTE_PHOTO[0], alt: QUOTE_PHOTO[1], tag: 'Fair prices, in the open.', badge: 'Typical UK costs', caption: 'From published UK trade price guides.', captionRight: `${all.length} jobs`, card: exampleCard(example) })}
      </section>
      <section aria-labelledby="all-jobs-title" class="pt-6 lg:pt-10">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div>
            ${label('Every job we price', 'mb-4')}
            <h2 id="all-jobs-title" class="${H2}">Find your job, see the fair price.</h2>
          </div>
          <p class="max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">Tap any job for what’s usually included, what pushes the price up and the questions to ask before you agree.</p>
        </div>
        <div id="cost-groups" class="mt-10 columns-1 gap-x-12 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:columns-2 sm:p-9 lg:columns-3">
          ${groups
            .map(
              g => `<section data-cost-group aria-labelledby="group-${escapeHtml(g.key)}" class="mb-9 break-inside-avoid last:mb-0">
              <h3 id="group-${escapeHtml(g.key)}" class="flex items-center justify-between gap-3 border-b border-[#DDE2D5] pb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]"><span>${escapeHtml(capitalise(g.t.label))} jobs</span><span>${g.jobs.length}</span></h3>
              <ul class="flex flex-col">${g.jobs
                .map(j => `<li data-cost-job="${escapeHtml(j.name.toLowerCase())}" class="border-t border-[#EEF0E9] first:border-t-0"><a href="/cost/${encodeURIComponent(j.slug)}" class="group flex items-baseline justify-between gap-4 py-2.5 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73]"><span class="text-[#263E34] decoration-[#929E73] underline-offset-4 group-hover:underline">${escapeHtml(j.name)}</span><span class="shrink-0 tabular-nums text-[#465245]">${gbp(j.low)}–${gbp(j.high)}</span></a></li>`)
                .join('')}</ul>
            </section>`,
            )
            .join('')}
        </div>
        <p id="cost-empty" hidden class="mt-10 rounded-[28px] border border-dashed border-[#DDE2D5] p-8 text-center ${ui.body}">No job matches that yet. <a href="/brief" class="${ui.link}">Describe it in your own words</a> and checked local professionals will quote.</p>
      </section>
      <section aria-labelledby="quote-check-title" class="pt-8">
        <div class="grid gap-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:p-9 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12">
          <div>
            <h2 id="quote-check-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Already got a quote?</h2>
            <p class="mt-2 max-w-md text-[15px] leading-relaxed text-[#465245]">See if the price is fair against the typical range, and check the company on Companies House. Free, in a few seconds.</p>
          </div>
          <form action="/quote-check#result" method="get" class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-end">
            <div>
              <label for="index-quote-job" class="mb-1.5 block text-sm text-[#465245]">The job</label>
              <select id="index-quote-job" name="job" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#263E34] outline-none focus:border-[#929E73] focus:ring-2 focus:ring-[#929E73]/30">${groups.map(g => `<optgroup label="${escapeHtml(capitalise(g.t.label))} jobs">${g.jobs.map(j => `<option value="${escapeHtml(j.slug)}"${j === example ? ' selected' : ''}>${escapeHtml(j.name)}</option>`).join('')}</optgroup>`).join('')}</select>
            </div>
            <div>
              <label for="index-quote-price" class="mb-1.5 block text-sm text-[#465245]">They quoted (£)</label>
              <input id="index-quote-price" name="price" type="number" inputmode="numeric" min="1" step="1" required placeholder="e.g. 140" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#263E34] outline-none placeholder:text-[#6A7566] focus:border-[#929E73] focus:ring-2 focus:ring-[#929E73]/30">
            </div>
            <button type="submit" class="h-[42px] rounded-xl bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">Check it</button>
          </form>
        </div>
      </section>
      <section aria-labelledby="numbers-title" class="mt-16 border-t border-[#DDE2D5] pt-16 lg:mt-24 lg:pt-24">
        <div class="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            ${label('How we price', 'mb-4')}
            <h2 id="numbers-title" class="${H2}">Where the numbers come from.</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">No guesswork and nothing to sell you: each range is the middle of what published UK guides say people pay.</p>
          </div>
          <ul class="grid min-w-0 gap-8 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:grid-cols-3 sm:p-9">
            ${[
              ['book-open', 'From published guides', 'Each range comes from UK trade price guides and surveys. A job’s page names its source where there is one.'],
              ['receipt', 'A normal daytime visit', 'Prices include VAT, for a standard job in working hours, outside London.'],
              ['map-pin', 'London and emergencies', `London usually runs about ${Math.round((LONDON - 1) * 100)}% higher, and out-of-hours call-outs about ${Math.round((URGENT - 1) * 100)}% more.`],
            ].map(([i, t, d]) => `<li><span aria-hidden="true" class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F3E9] text-[#244B3D]">${icon(i, 18)}</span><h3 class="mt-4 text-[15px] font-medium text-[#263E34]">${t}</h3><p class="mt-1.5 text-sm leading-relaxed text-[#465245]">${d}</p></li>`).join('')}
          </ul>
        </div>
      </section>
      <script>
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
  return homeScale(renderPage(
    template,
    {
      title: 'How much do home repairs cost? Typical UK prices for common jobs — Hobwell',
      description: 'Typical UK costs for common plumbing, heating, electrical and other home jobs, including VAT. Check a quote against the range and see what to ask.',
      url: `${origin}/cost`,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'Job costs', path: '/cost' }])],
    },
    body,
  ))
}
