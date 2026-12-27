import 'server-only'
import { COST_DETAILS } from '@/lib/cost-details'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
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
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

export async function costJob(slug: string) {
  return (await quoteJobs()).find(j => j.slug === slug) ?? null
}

function slider(job: QuoteJob) {
  const min = Math.max(1, Math.floor((job.low * 0.4) / 5) * 5)
  const max = Math.ceil((job.high * URGENT * LONDON * 1.4) / 5) * 5
  const start = Math.round((job.low + job.high) / 2 / 5) * 5
  return `
      <section aria-labelledby="slider-title" class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
        <h2 id="slider-title" class="text-lg font-normal tracking-tight">Where does your quote sit?</h2>
        <form id="cost-check" action="/quote-check" method="get" class="mt-4 flex flex-col gap-4">
          <input type="hidden" name="job" value="${escapeHtml(job.slug)}">
          <label class="flex flex-col gap-2 text-sm text-[#4E5B4C]">Your quote, including VAT
            <span class="flex items-center gap-4">
              <input name="price" type="range" min="${min}" max="${max}" step="5" value="${start}" class="w-full accent-[#244B3D]" aria-describedby="cost-verdict">
              <output id="cost-price" class="w-24 shrink-0 text-right text-2xl tabular-nums tracking-tight text-[#263E34]">${gbp(start)}</output>
            </span>
          </label>
          <div class="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#263E34]">
            <label class="flex items-center gap-2"><input name="london" value="1" type="checkbox" class="h-4 w-4 accent-[#244B3D]">In London</label>
            <label class="flex items-center gap-2"><input name="urgent" value="1" type="checkbox" class="h-4 w-4 accent-[#244B3D]">Emergency or out of hours</label>
          </div>
          <p id="cost-verdict" aria-live="polite" class="rounded-xl bg-[#F0F3E9] px-4 py-3 text-[15px] leading-relaxed text-[#263E34]"></p>
          <button type="submit" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Check this quote properly${icon('arrow-right', 16)}</button>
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
    .map(([q, a]) => `<div class="border-t border-[#DDE2D5] py-4"><h3 class="text-[15px] font-normal text-[#263E34]">${escapeHtml(q)}</h3><p class="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-[#4E5B4C]">${escapeHtml(a)}</p></div>`)
    .join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Job costs', href: '/cost' }, { name }])}
      <section class="flex flex-col gap-8 pb-12 pt-2 lg:flex-row lg:items-start lg:gap-14">
        <div class="lg:w-[44%]">
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#4E5B4C]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Typical UK cost</p>
          <h1 class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(name)}: how much it costs</h1>
          <p class="mt-5 text-5xl font-normal tabular-nums tracking-tight text-[#263E34]">${range}</p>
          <p class="mt-3 text-pretty text-[15px] leading-relaxed text-[#4E5B4C]">The typical UK price including VAT, for a normal daytime visit outside London. ${source ? `Range from <a href="${escapeHtml(job.source!)}" rel="noopener" class="${link}">${escapeHtml(source)}</a>’s published cost guide.` : 'From published UK trade price guides.'}</p>
          ${
            real
              ? `<p class="mt-5 flex items-start gap-2 rounded-xl bg-[#F0F3E9] px-4 py-3 text-[15px] leading-relaxed text-[#263E34]">${icon('users', 16, 'mt-1 text-[#244B3D]')}<span>Real quotes checked on Hobwell in the last year: <strong class="font-medium">${gbp(real.middleLow)} to ${gbp(real.middleHigh)}</strong>, median ${gbp(real.median)}, from ${real.people} people.</span></p>`
              : ''
          }
          <div class="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href="${briefHref}" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1B3B30] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D]">Get 3 quotes from checked ${escapeHtml(trade.label)}s${icon('arrow-right', 16)}</a>
            ${trade.local ? `<a href="${trade.local}" class="border-b border-[#929E73] pb-0.5 text-sm text-[#244B3D]">Find one near you</a>` : ''}
          </div>
        </div>
        <div class="lg:flex-1">${slider(job)}</div>
      </section>

      ${
        detail
          ? `<section aria-labelledby="included-title" class="grid gap-10 border-t border-[#DDE2D5] py-12 lg:grid-cols-2 lg:gap-16">
        <div class="flex flex-col gap-8">
          <div>
            <h2 id="included-title" class="text-2xl font-normal tracking-tight">What’s usually included</h2>
            <p class="mt-3 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(detail.included)}</p>
            <p class="mt-3 flex items-start gap-2 text-[15px] leading-relaxed text-[#4E5B4C]">${icon('clock', 16, 'mt-1 text-[#929E73]')}<span>${escapeHtml(detail.time)}</span></p>
          </div>
          ${detail.paperwork ? `<div class="rounded-2xl bg-[#F0F3E9] p-5"><h2 class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('file-check-2', 18, 'text-[#244B3D]')}Paperwork and the rules</h2><p class="mt-2 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(detail.paperwork)}</p></div>` : ''}
        </div>
        <div class="flex flex-col gap-8">
          <div>
            <h2 class="text-2xl font-normal tracking-tight">What pushes the price up</h2>
            <ul class="mt-4 flex flex-col">${detail.drivers.map(d => `<li class="flex items-start gap-2 border-t border-[#DDE2D5] py-3 text-[15px] leading-relaxed text-[#263E34]">${icon('trending-up', 16, 'mt-1 text-[#929E73]')}${escapeHtml(d)}</li>`).join('')}</ul>
          </div>
          <div>
            <h2 class="text-lg font-normal tracking-tight">Can you do it yourself?</h2>
            <p class="mt-2 text-[15px] leading-relaxed text-[#4E5B4C]">${escapeHtml(detail.diy)}</p>
          </div>
        </div>
      </section>`
          : ''
      }

      <section aria-labelledby="ask-title" class="grid gap-10 border-t border-[#DDE2D5] py-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="ask-title" class="text-2xl font-normal tracking-tight">Questions to ask before you agree</h2>
          <ul class="mt-4 flex flex-col">${questions.map(q => `<li class="flex items-start gap-2 border-t border-[#DDE2D5] py-3 text-[15px] leading-relaxed text-[#263E34]">${icon('check', 16, 'mt-1 text-[#244B3D]')}${escapeHtml(q)}</li>`).join('')}</ul>
        </div>
        <div>
          <h2 class="text-2xl font-normal tracking-tight">London and emergencies</h2>
          <dl class="mt-4 flex flex-col">
            ${[
              ['Normal visit, outside London', range],
              ['London', `${gbp(job.low * LONDON)} to ${gbp(job.high * LONDON)}`],
              ['Emergency or out of hours', `${gbp(job.low * URGENT)} to ${gbp(job.high * URGENT)}`],
            ]
              .map(([k, v]) => `<div class="flex items-baseline justify-between gap-4 border-t border-[#DDE2D5] py-3"><dt class="text-[15px] text-[#4E5B4C]">${k}</dt><dd class="text-lg tabular-nums text-[#263E34]">${v}</dd></div>`)
              .join('')}
          </dl>
          <p class="mt-3 text-sm text-[#4E5B4C]">Before you pay a deposit, <a href="/check" class="${link}">check the company</a> on Companies House.</p>
        </div>
      </section>

      <section aria-labelledby="faq-title" class="border-t border-[#DDE2D5] py-12">
        <h2 id="faq-title" class="text-2xl font-normal tracking-tight">Common questions</h2>
        <div class="mt-4 border-b border-[#DDE2D5]">${faqHtml}</div>
      </section>

      ${
        related.length
          ? `<nav aria-labelledby="related-title" class="mb-12 border-t border-[#DDE2D5] py-10">
        <h2 id="related-title" class="text-lg font-normal tracking-tight">Other ${escapeHtml(trade.label)} jobs</h2>
        <ul class="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">${related.map(j => `<li class="flex items-baseline justify-between gap-3 text-[15px]"><a href="/cost/${encodeURIComponent(j.slug)}" class="${link}">${escapeHtml(j.name)}</a><span class="shrink-0 text-sm tabular-nums text-[#4E5B4C]">${gbp(j.low)}–${gbp(j.high)}</span></li>`).join('')}</ul>
        <p class="mt-5 text-sm"><a href="/cost" class="${link}">All job costs</a></p>
      </nav>`
          : ''
      }`

  return renderPage(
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
  )
}

export async function costIndexPage(origin: string) {
  const [template, all] = await Promise.all([loadTemplate('town'), quoteJobs()])
  const groups = Object.entries(TRADES)
    .map(([key, t]) => ({ t, jobs: all.filter(j => j.trade === key) }))
    .filter(g => g.jobs.length)
  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Job costs' }])}
      <section class="pb-10 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#4E5B4C]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Typical UK costs</p>
        <h1 class="mt-4 max-w-2xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-5xl">What common home jobs cost.</h1>
        <p class="mt-5 max-w-xl text-pretty text-[17px] leading-relaxed text-[#4E5B4C]">Typical UK prices including VAT, from published trade price guides. Pick a job to check a quote against it.</p>
      </section>
      <div class="mb-12 grid gap-10 border-t border-[#DDE2D5] pt-10 sm:grid-cols-2 lg:grid-cols-3">
        ${groups
          .map(
            g => `<section><h2 class="text-lg font-normal tracking-tight">${escapeHtml(g.t.label.charAt(0).toUpperCase() + g.t.label.slice(1))} jobs</h2><ul class="mt-3 flex flex-col">${g.jobs
              .map(j => `<li class="flex items-baseline justify-between gap-3 border-t border-[#DDE2D5] py-2.5 text-[15px]"><a href="/cost/${encodeURIComponent(j.slug)}" class="${link}">${escapeHtml(j.name)}</a><span class="shrink-0 text-sm tabular-nums text-[#4E5B4C]">${gbp(j.low)}–${gbp(j.high)}</span></li>`)
              .join('')}</ul></section>`,
          )
          .join('')}
      </div>`
  return renderPage(
    template,
    {
      title: 'How much do home repairs cost? Typical UK prices for common jobs — Hobwell',
      description: 'Typical UK costs for common plumbing, heating, electrical and other home jobs, including VAT. Check a quote against the range and see what to ask.',
      url: `${origin}/cost`,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'Job costs', path: '/cost' }])],
    },
    body,
  )
}
