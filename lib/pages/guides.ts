import 'server-only'
import { renderMarkdown } from 'v0-cms'
import { formatDate as cmsDate } from 'v0-cms/react'
import { publishedGuides } from '@/lib/cms'
import { HOB_WAVE_SVG, HOB_WAVE_VIEWBOX } from '@/lib/hob-mark'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { regsCheckerHref } from '@/lib/pages/building-regs'
import { breadcrumbLd, breadcrumbs, briefForm, type BriefFor } from '@/lib/pages/town'
import { shareImage } from '@/lib/share-cards'

// /guides/<slug>: cost guides and homeowner checklists, written in the CMS (.v0-cms/guides). Each one carries a quote
// box that starts a brief for the right Hobwell service, so a reader comparing prices can get real quotes in one step.

type Guide = Awaited<ReturnType<typeof publishedGuides>>[number]

const link = 'text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4'
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`
const KIND_LABEL = { 'cost-guide': 'Cost guide', checklist: 'Checklist' } as const

// The CMS renders Markdown to plain HTML; these styles give it the site's type scale and rhythm.
const PROSE_CSS = `
  .hb-prose { color: #1E4A3E; font-size: 16px; line-height: 1.7; }
  .hb-prose > * + * { margin-top: 1em; }
  .hb-prose h2 { margin-top: 2.2em; font-size: 1.35rem; line-height: 1.3; font-weight: 400; letter-spacing: -0.01em; }
  .hb-prose h3 { margin-top: 1.8em; font-size: 1.1rem; font-weight: 500; }
  .hb-prose p, .hb-prose li { color: #4E5B4C; }
  .hb-prose strong { color: #1E4A3E; font-weight: 500; }
  .hb-prose ul, .hb-prose ol { padding-left: 1.25em; }
  .hb-prose ul { list-style: disc; }
  .hb-prose ol { list-style: decimal; }
  .hb-prose li + li { margin-top: 0.45em; }
  .hb-prose li::marker { color: #2E6A56; }
  .hb-prose a { color: #1E4A3E; text-decoration: underline; text-decoration-color: #2E6A56; text-underline-offset: 4px; }
  /* Beside the guide the quote box is narrow: it starts flush, and the button shows just its arrow (it keeps its aria-label). */
  @media (min-width: 1024px) {
    #guide-aside > div > section:first-child { margin-top: 0; }
    #guide-aside #town-brief button span { display: none; }
  }
`

// Same output as the CMS's <Content> component. The pages here are HTML strings, and react-dom/server isn't
// allowed in route handlers, so the Markdown is rendered directly.
const articleHtml = (markdown: string) => `<div class="v0-cms-content hb-prose max-w-2xl">${renderMarkdown(markdown)}</div>`
const formatDate = (date: string) => cmsDate(date, 'en-GB')

function briefFor(guide: Guide): BriefFor | null {
  const { service, tradePlural, example, priceTable } = guide.data
  if (!service || !tradePlural) return null
  const totals = priceTable.filter(r => !r.unit)
  return {
    singular: tradePlural.replace(/s$/, ''),
    briefTrade: service,
    example: example ?? '',
    range: totals.length ? [Math.min(...totals.map(r => r.low)), Math.max(...totals.map(r => r.high))] : null,
  }
}

/**
 * A one-sentence answer to a cost guide's title question, built from its own price table, so it always matches
 * the table: what search answer boxes and AI overviews quote. Null for guides without prices or a "How much does"
 * title.
 */
function shortAnswer(guide: Guide) {
  // A guide can give its own (for "what to do" guides); cost guides build theirs from the price table.
  if (guide.data.shortAnswer?.trim()) return { question: guide.data.title.replace(/\s*\(\d{4}\)\s*$/, ''), answer: guide.data.shortAnswer.trim() }
  const totals = guide.data.priceTable.filter(r => !r.unit)
  const extras = guide.data.priceTable.filter(r => r.unit)
  const m = /^How much (?:does|do|is) (?:(a|an|the) )?(.+?) cost\b/i.exec(guide.data.title)
  if (!totals.length || !m) return null
  const year = guide.data.reviewed.slice(0, 4)
  const subject = `${m[1] ? `${m[1]} ` : ''}${m[2]}`
  const cap = subject.charAt(0).toUpperCase() + subject.slice(1)
  const low = Math.min(...totals.map(r => r.low))
  const high = Math.max(...totals.map(r => r.high))
  const cheapest = [...totals].sort((a, b) => a.low - b.low)[0]
  const dearest = [...totals].sort((a, b) => b.high - a.high)[0]
  // Lowercase a leading ordinary word only, so acronyms like "EICR" stay as they are.
  const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s)
  const span = totals.length > 1 && cheapest !== dearest ? `, from ${pounds(cheapest.low)}–${pounds(cheapest.high)} (${lower(cheapest.item)}) to ${pounds(dearest.low)}–${pounds(dearest.high)} (${lower(dearest.item)})` : ''
  const extra = extras[0] ? ` ${extras[0].item} adds ${pounds(extras[0].low)}–${pounds(extras[0].high)}.` : ''
  return {
    question: guide.data.title.replace(/\s*\(\d{4}\)\s*$/, ''),
    answer: `${cap} typically costs ${pounds(low)}–${pounds(high)} in the UK in ${year}${span}.${extra}`,
  }
}

function priceTable(guide: Guide) {
  const rows = guide.data.priceTable
  if (!rows.length) return ''
  return `
        <section aria-labelledby="prices-title" class="mt-8 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="prices-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Typical UK prices at a glance</h2>
          <table class="mt-3 w-full text-left text-[15px]">
            <caption class="sr-only">${escapeHtml(guide.data.title)}: typical prices</caption>
            <thead><tr class="border-b border-[#EADFC6] text-sm text-[#3F5C53]"><th scope="col" class="py-2.5 pr-4 font-normal">Job</th><th scope="col" class="py-2.5 text-right font-normal">Typical price</th></tr></thead>
            <tbody>${rows.map(r => `<tr class="border-b border-[#EADFC6] last:border-0"><td class="py-3 pr-4 text-[#1E4A3E]">${escapeHtml(r.item)}</td><td class="whitespace-nowrap py-3 text-right tabular-nums text-[#1E4A3E]">${r.unit && /\bextra\b/i.test(r.unit) ? '+' : ''}${pounds(r.low)}–${pounds(r.high)}${r.unit ? ` <span class="text-sm text-[#3F5C53]">${escapeHtml(r.unit)}</span>` : ''}</td></tr>`).join('')}</tbody>
          </table>
          ${guide.data.priceNote ? `<p class="mt-3 text-sm leading-relaxed text-[#3F5C53]">${escapeHtml(guide.data.priceNote)}</p>` : ''}
          <p class="mt-2 text-xs text-[#3F5C53]">Prices checked ${escapeHtml(formatDate(guide.data.reviewed))}. Use the <a href="/tools#tool-quote" class="${link}">free quote checker</a> to compare a price you’ve been given.</p>
        </section>`
}

function quoteBox(guide: Guide) {
  const brief = briefFor(guide)
  const who = brief ? `checked local ${guide.data.tradePlural}` : 'checked local tradespeople'
  return `
        <section aria-labelledby="quotes-title" class="relative mt-8 rounded-2xl border border-[#EADFC6] bg-[#FBF1DE] p-5 sm:p-6">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="${HOB_WAVE_VIEWBOX}" aria-hidden="true" focusable="false" class="pointer-events-none absolute -top-9 right-4 h-[4.5rem] w-[4.5rem]">${HOB_WAVE_SVG}</svg>
          <h2 id="quotes-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] pr-16 text-lg font-bold tracking-[-0.01em] text-balance">Get up to 3 free quotes from ${escapeHtml(who)}</h2>
          <p class="mt-1.5 max-w-xl text-sm leading-relaxed text-[#3F5C53]">Every professional’s ID and insurance is checked before they see your brief. Free to post, no account needed to start, and nothing is booked until you choose.</p>
          ${briefForm({ postcode: 'HP13', area: '' }, brief)}
        </section>`
}

// Which Building Regulations checker answer a guide's service links to. Services the checker doesn't cover (tree
// work is about preservation orders, not Building Regulations) get no link; guides with no service get the job list.
const REGS_JOB_FOR_SERVICE: Record<string, string | null> = { Heating: 'boiler', Electrical: 'electrics', Plumbing: 'bathroom', 'Building & extensions': 'extension', 'Tree removal': null }

function regsCallout(guide: Guide) {
  const service = guide.data.service
  const job = service ? REGS_JOB_FOR_SERVICE[service] : undefined
  if (service && !job) return ''
  return `
        <a href="${regsCheckerHref(job ?? undefined)}" class="group mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] px-5 py-4 transition hover:border-[#E9A23B]">
          <span class="flex items-start gap-3">
            <i data-lucide="clipboard-check" class="mt-0.5 shrink-0 text-[#1E4A3E]" style="width:18px;height:18px"></i>
            <span><span class="block text-[15px] text-[#1E4A3E]">Does this job need Building Regulations approval?</span><span class="block text-sm text-[#3F5C53]">Check in under a minute, and see who must or should do the work.</span></span>
          </span>
          <i data-lucide="arrow-right" class="shrink-0 text-[#2E6A56] transition group-hover:translate-x-0.5 group-hover:text-[#1E4A3E]" style="width:16px;height:16px"></i>
        </a>`
}

function faqSection(guide: Guide) {
  if (!guide.data.faqs.length) return ''
  const items = guide.data.faqs
    .map(f => `<details class="group border-t border-[#EADFC6] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#1E4A3E] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(f.question)}<i data-lucide="plus" class="shrink-0 text-[#2E6A56] transition-transform group-open:rotate-45 motion-reduce:transition-none" style="width:16px;height:16px"></i></summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#3F5C53]">${escapeHtml(f.answer)}</p></details>`)
    .join('')
  return `
        <section aria-labelledby="faq-title" class="mt-12">
          <h2 id="faq-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]">Questions</h2>
          <div class="mt-3 max-w-2xl border-b border-[#EADFC6]">${items}</div>
        </section>`
}

/** Up to four other guides, sharing the most tags first. */
function related(guide: Guide, all: Guide[]) {
  const others = all
    .filter(g => g.slug !== guide.slug)
    .map(g => ({ g, score: g.data.tags.filter(t => guide.data.tags.includes(t)).length + (g.data.kind === guide.data.kind ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
  if (!others.length) return ''
  return `
      <nav aria-labelledby="related-title" class="mt-12 border-t border-[#EADFC6] py-8">
        <h2 id="related-title" class="text-sm text-[#3F5C53]">More guides</h2>
        <ul class="mt-4 grid gap-4 sm:grid-cols-2">${others.map(({ g }) => `<li><a href="/guides/${g.slug}" class="group flex h-full flex-col rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 transition hover:border-[#E9A23B]"><span class="text-xs uppercase tracking-widest text-[#3F5C53]">${KIND_LABEL[g.data.kind]}</span><span class="mt-2 text-[15px] leading-snug text-[#1E4A3E] group-hover:text-[#1E4A3E]">${escapeHtml(g.data.title)}</span></a></li>`).join('')}</ul>
      </nav>`
}

export async function guidePage(slug: string, origin: string) {
  const all = await publishedGuides()
  const guide = all.find(g => g.slug === slug)
  if (!guide) return null
  const template = await loadTemplate('town')
  const path = `/guides/${guide.slug}`
  const d = guide.data
  const short = shortAnswer(guide)
  const faqs = short && !d.faqs.some(f => f.question.toLowerCase() === short.question.toLowerCase()) ? [short, ...d.faqs] : d.faqs

  const body = `
      <style>${PROSE_CSS}</style>
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Guides', href: '/guides' }, { name: d.title }])}
      <article class="grid pb-6 pt-2 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-x-14">
        <div class="min-w-0 max-w-2xl lg:col-start-1">
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#3F5C53]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>${KIND_LABEL[d.kind]} · Updated ${escapeHtml(formatDate(d.reviewed))}</p>
          <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-4xl">${escapeHtml(d.title)}</h1>
          ${d.description ? `<p class="mt-4 text-pretty text-[17px] leading-relaxed text-[#1E4A3E]">${escapeHtml(d.description)}</p>` : ''}
          ${short ? `<p id="short-answer" class="mt-6 text-pretty rounded-2xl bg-[#FBF1DE] px-5 py-4 text-[16px] leading-relaxed text-[#1E4A3E]"><strong class="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#2E6A56]"><span aria-hidden="true" class="h-2 w-2 rounded-full bg-[#E9A23B]"></span>Short answer</strong> ${escapeHtml(short.answer)}</p>` : ''}
          ${priceTable(guide)}
        </div>
        <!-- On wide screens the quote box sits beside the guide and stays in view while reading; on phones it follows the short answer. -->
        <aside id="guide-aside" aria-label="Get quotes" class="min-w-0 max-w-2xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-10">
          <div class="lg:sticky lg:top-6">
            ${quoteBox(guide)}
            ${regsCallout(guide)}
          </div>
        </aside>
        <div class="min-w-0 max-w-2xl lg:col-start-1">
          <div class="mt-10">${articleHtml(guide.body)}</div>
          ${faqSection(guide)}
        </div>
      </article>
      ${related(guide, all)}`

  return renderPage(
    template,
    {
      title: `${d.title} — Hobwell`,
      description: d.description ?? d.title,
      url: `${origin}${path}`,
      image: shareImage(origin, 'guide', guide.slug),
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }, { name: d.title, path }]),
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: d.title,
          description: d.description,
          datePublished: d.date,
          dateModified: d.reviewed,
          url: `${origin}${path}`,
          author: { '@type': 'Organization', name: 'Hobwell', url: origin },
          publisher: { '@type': 'Organization', name: 'Hobwell', url: origin, logo: { '@type': 'ImageObject', url: `${origin}/hobwell/icons/logo-512.png` } },
        },
        ...(faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }] : []),
      ],
    },
    body,
  )
}

/** The cost guides and checklists, for the /guides page. */
export async function guideListHtml() {
  const all = await publishedGuides()
  if (!all.length) return ''
  const list = (kind: Guide['data']['kind']) =>
    all
      .filter(g => g.data.kind === kind)
      .map(g => `<li class="border-t border-[#EADFC6]"><a href="/guides/${g.slug}" class="group flex items-baseline justify-between gap-4 py-3.5"><span class="text-[15px] leading-snug text-[#1E4A3E] group-hover:text-[#1E4A3E]">${escapeHtml(g.data.title)}</span><i data-lucide="arrow-right" class="shrink-0 text-[#2E6A56] transition group-hover:translate-x-0.5" style="width:16px;height:16px"></i></a></li>`)
      .join('')
  return `
        <section id="cost-guides" aria-labelledby="cost-guides-title" class="scroll-mt-6 border-t border-[#EADFC6] py-10">
          <div class="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 id="cost-guides-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em] sm:text-2xl">UK cost guides</h2>
              <p class="mt-2 text-[15px] leading-relaxed text-[#3F5C53]">What common jobs cost in 2026, what a fair quote includes, and quotes from checked local professionals.</p>
              <ul class="mt-4 border-b border-[#EADFC6]">${list('cost-guide')}</ul>
            </div>
            <div>
              <h2 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em] sm:text-2xl">Before you hire</h2>
              <p class="mt-2 text-[15px] leading-relaxed text-[#3F5C53]">Checklists for the days before you choose someone.</p>
              <ul class="mt-4 border-b border-[#EADFC6]">${list('checklist')}</ul>
            </div>
          </div>
        </section>`
}
