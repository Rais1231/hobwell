import 'server-only'
import { renderMarkdown } from 'v0-cms'
import { formatDate as cmsDate } from 'v0-cms/react'
import { publishedGuides } from '@/lib/cms'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { regsCheckerHref } from '@/lib/pages/building-regs'
import { paperworkFor, paperworkSection } from '@/lib/pages/paperwork'
import { TOWNS, TOWN_TRADES } from '@/lib/towns'
import { breadcrumbLd, breadcrumbs, briefForm, type BriefFor } from '@/lib/pages/town'
import { cardHead, homeScale, label, spread, ui } from '@/lib/pages/ui'
import { shareImage } from '@/lib/share-cards'

// /guides/<slug>: cost guides and homeowner checklists, written in the CMS (.v0-cms/guides). Each one carries a quote
// box that starts a brief for the right Hobwell service, so a reader comparing prices can get real quotes in one step.

type Guide = Awaited<ReturnType<typeof publishedGuides>>[number]

const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`
const KIND_LABEL = { 'cost-guide': 'Cost guide', checklist: 'Checklist' } as const

// The CMS renders Markdown to plain HTML; these styles give it the site's type scale and rhythm.
const PROSE_CSS = `
  .hb-prose { color: #263E34; font-size: 16px; line-height: 1.7; }
  html[data-scale="home"] .hb-prose { font-size: 18px; }
  .hb-prose > * + * { margin-top: 1em; }
  .hb-prose h2 { margin-top: 2.2em; font-family: 'Plus Jakarta Sans', 'Manrope Fallback', sans-serif; font-size: 1.6rem; line-height: 1.2; font-weight: 500; letter-spacing: -0.02em; color: #263E34; }
  .hb-prose h3 { margin-top: 1.8em; font-family: 'Plus Jakarta Sans', 'Manrope Fallback', sans-serif; font-size: 1.15rem; font-weight: 500; letter-spacing: -0.01em; color: #263E34; }
  .hb-prose p, .hb-prose li { color: #465245; }
  .hb-prose strong { color: #263E34; font-weight: 500; }
  .hb-prose ul, .hb-prose ol { padding-left: 1.25em; }
  .hb-prose ul { list-style: disc; }
  .hb-prose ol { list-style: decimal; }
  .hb-prose li + li { margin-top: 0.45em; }
  .hb-prose li::marker { color: #929E73; }
  .hb-prose a { color: #244B3D; text-decoration: underline; text-decoration-color: #929E73; text-underline-offset: 4px; }
  /* Beside the guide the quote box is narrow: it starts flush, and the button shows just its arrow (it keeps its aria-label). */
  @media (min-width: 1024px) {
    #guide-aside > div > section:first-child { margin-top: 0; }
    #guide-aside #town-brief button span { display: none; }
  }
 .hb-prose table { width: 100%; border-collapse: collapse; margin: 1.25rem 0; font-size: 15px; } .hb-prose th { text-align: left; font-weight: 500; color: #465245; font-size: 13px; padding: 0 12px 8px 0; border-bottom: 1px solid #DDE2D5; } .hb-prose td { vertical-align: top; padding: 10px 12px 10px 0; border-bottom: 1px solid #EEF0E9; color: #263E34; } .hb-prose td:first-child { width: 42%; }`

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
        <section aria-labelledby="prices-title" class="mt-10 ${ui.card} p-6 sm:p-8">
          ${cardHead('Typical UK prices', `Checked ${formatDate(guide.data.reviewed)}`)}
          <h2 id="prices-title" class="mt-5 ${ui.h3}">Typical UK prices at a glance</h2>
          <table class="mt-3 w-full text-left text-[15px]">
            <caption class="sr-only">${escapeHtml(guide.data.title)}: typical prices</caption>
            <thead><tr class="border-b border-[#EEF0E9] text-sm text-[#465245]"><th scope="col" class="py-3 pr-4 font-normal">Job</th><th scope="col" class="py-3 text-right font-normal">Typical price</th></tr></thead>
            <tbody>${rows.map(r => `<tr class="border-b border-[#EEF0E9] last:border-0"><td class="py-3.5 pr-4 text-[#263E34]">${escapeHtml(r.item)}</td><td class="whitespace-nowrap py-3.5 text-right font-['Plus_Jakarta_Sans'] text-base font-medium text-[#263E34]">${r.unit && /\bextra\b/i.test(r.unit) ? '+' : ''}${pounds(r.low)}–${pounds(r.high)}${r.unit ? ` <span class="text-sm text-[#465245]">${escapeHtml(r.unit)}</span>` : ''}</td></tr>`).join('')}</tbody>
          </table>
          ${guide.data.priceNote ? `<p class="mt-3 text-sm leading-relaxed text-[#465245]">${escapeHtml(guide.data.priceNote)}</p>` : ''}
          <p class="mt-3 text-[13px] text-[#465245]">Use the <a href="/tools#tool-quote" class="${link}">free quote checker</a> to compare a price you’ve been given.</p>
        </section>`
}

function quoteBox(guide: Guide) {
  const brief = briefFor(guide)
  const who = brief ? `checked local ${guide.data.tradePlural}` : 'checked local tradespeople'
  return `
        <section aria-labelledby="quotes-title" class="mt-8 ${ui.tint} p-6 sm:p-7">
          <div class="flex items-center justify-between gap-3 border-b border-[#DDE2D5] pb-4 ${ui.mono}"><span>Get quotes</span><span>Free to post</span></div>
          <h2 id="quotes-title" class="mt-5 ${ui.h3} text-balance">Get up to 3 free quotes from ${escapeHtml(who)}</h2>
          <p class="mt-2 max-w-xl text-sm leading-relaxed text-[#465245]">Every professional’s ID and insurance is checked before they see your brief. Free to post, no account needed to start, and nothing is booked until you choose.</p>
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
        <a href="${regsCheckerHref(job ?? undefined)}" class="group mt-4 flex items-center justify-between gap-4 rounded-[22px] border border-[#EEF0E9] bg-[#FFFFFF] px-6 py-5 shadow-[0_24px_50px_-36px_rgba(35,62,50,0.4)] transition hover:border-[#DDE2D5]">
          <span class="flex items-start gap-3">
            <i data-lucide="clipboard-check" class="mt-0.5 shrink-0 text-[#244B3D]" style="width:18px;height:18px"></i>
            <span><span class="block text-[15px] text-[#263E34]">Does this job need Building Regulations approval?</span><span class="block text-sm text-[#465245]">Check in under a minute, and see who must or should do the work.</span></span>
          </span>
          <i data-lucide="arrow-right" class="shrink-0 text-[#929E73] transition group-hover:translate-x-0.5 group-hover:text-[#244B3D]" style="width:16px;height:16px"></i>
        </a>`
}

function faqSection(guide: Guide) {
  if (!guide.data.faqs.length) return ''
  const items = guide.data.faqs
    .map(f => `<details class="group border-t border-[#EEF0E9] py-4 first:border-t-0"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(f.question)}<i data-lucide="plus" class="shrink-0 text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none" style="width:16px;height:16px"></i></summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#465245]">${escapeHtml(f.answer)}</p></details>`)
    .join('')
  return `
        <section aria-labelledby="faq-title" class="mt-14 ${ui.card} p-6 sm:p-8">
          ${cardHead('Good to know', `${guide.data.faqs.length} questions`)}
          <h2 id="faq-title" class="mt-5 ${ui.h3}">Questions</h2>
          <div class="mt-2">${items}</div>
        </section>`
}

/** Up to four other guides, sharing the most tags first. */
// The guide's trade in every town Hobwell covers, so a national guide leads to the local pages people can act on.
function nearYou(guide: Guide) {
  const trade = TOWN_TRADES.find(t => t.service === guide.data.service)
  if (!trade) return ''
  return `
        <section aria-labelledby="near-title" class="mt-12 ${ui.card} p-6 sm:p-8">
          <h2 id="near-title" class="${ui.h3}">Find checked ${escapeHtml(trade.plural.toLowerCase())} near you</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#465245]">Local prices, the longest-trading companies on the register, and quotes from ${escapeHtml(trade.plural.toLowerCase())} whose ID and insurance we’ve checked.</p>
          <ul class="mt-4 flex flex-wrap gap-2">${TOWNS.map(t => `<li><a href="/${trade.slug}/${t.slug}" class="inline-flex rounded-full border border-[#DDE2D5] px-3 py-1.5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">${escapeHtml(trade.plural)} in ${escapeHtml(t.name)}</a></li>`).join('')}</ul>
        </section>`
}

function related(guide: Guide, all: Guide[]) {
  const others = all
    .filter(g => g.slug !== guide.slug)
    .map(g => ({ g, score: g.data.tags.filter(t => guide.data.tags.includes(t)).length + (g.data.kind === guide.data.kind ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
  if (!others.length) return ''
  return `
      <nav aria-labelledby="related-title" class="mt-16 pb-6">
        ${label('Keep reading')}
        <h2 id="related-title" class="mt-4 ${ui.h2}">More guides</h2>
        <ul class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">${others.map(({ g }) => `<li><a href="/guides/${g.slug}" class="group flex h-full flex-col rounded-[22px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_24px_50px_-36px_rgba(35,62,50,0.4)] transition hover:-translate-y-0.5 hover:border-[#DDE2D5]"><span class="${ui.mono}">${KIND_LABEL[g.data.kind]}</span><span class="mt-3 font-['Plus_Jakarta_Sans'] text-base font-medium leading-snug tracking-[-0.01em] text-[#263E34]">${escapeHtml(g.data.title)}</span><span class="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm text-[#244B3D]">Read the guide<i data-lucide="arrow-right" class="transition group-hover:translate-x-0.5" style="width:14px;height:14px" aria-hidden="true"></i></span></a></li>`).join('')}</ul>
      </nav>`
}

// Each guide opens with the photo for its kind of job (shared with the trade pages), else the guides photo.
const GUIDE_PHOTOS: Record<string, [src: string, alt: string]> = {
  Plumbing: ['/hobwell/img/trade-plumbers.webp', 'A Belfast sink with a brass mixer tap, the oak cabinet below open to show tidy copper pipework'],
  Heating: ['/hobwell/img/trade-heating-engineers.webp', 'A white combi boiler on a sage green wall above neatly clipped copper pipes'],
  'Air conditioning / HVAC': ['/hobwell/img/trade-heating-engineers.webp', 'A white combi boiler on a sage green wall above neatly clipped copper pipes'],
  Electrical: ['/hobwell/img/trade-electricians.webp', 'A brass light switch and new double socket on a sage green hallway wall, under a warm pendant light'],
  Handyman: ['/hobwell/img/trade-handymen.webp', 'New oak floating shelves with books and ceramics, beside a rehung panel door and a canvas tool roll'],
  Gardening: ['/hobwell/img/trade-gardeners.webp', 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light'],
  'Tree removal': ['/hobwell/img/trade-gardeners.webp', 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light'],
  'Roof & driveway cleaning': ['/hobwell/img/trade-gardeners.webp', 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light'],
  'Roofing & driveways': ['/hobwell/img/trade-gardeners.webp', 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light'],
}
const GUIDES_PHOTO: [string, string] = ['/hobwell/img/guides.webp', 'A tidy workbench with a canvas tool roll, a spirit level and copper pipe against a sage green wall']

export async function guidePage(slug: string, origin: string) {
  const all = await publishedGuides()
  const guide = all.find(g => g.slug === slug)
  if (!guide) return null
  const template = await loadTemplate('town')
  const path = `/guides/${guide.slug}`
  const d = guide.data
  const short = shortAnswer(guide)
  const paperwork = paperworkFor(guide.slug)
  // The paperwork question joins the guide's own questions (shown and in the FAQ data), unless the guide asks it already.
  const paperFaq = paperwork && !d.faqs.some(f => /certificate|paperwork/i.test(f.question)) ? { question: 'Will I get a certificate for the work?', answer: paperwork.answer } : null
  const shownGuide = paperFaq ? { ...guide, data: { ...d, faqs: [...d.faqs, paperFaq] } } : guide
  const ownFaqs = shownGuide.data.faqs
  const faqs = short && !ownFaqs.some(f => f.question.toLowerCase() === short.question.toLowerCase()) ? [short, ...ownFaqs] : ownFaqs

  const body = `
      <style>${PROSE_CSS}</style>
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'Guides', href: '/guides' }, { name: d.title }])}
      <article class="grid pb-6 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:gap-x-20 lg:pt-8">
        <div class="min-w-0 max-w-2xl lg:col-start-1">
          ${label(`${KIND_LABEL[d.kind]} · Updated ${formatDate(d.reviewed)}`)}
          <h1 class="mt-6 ${ui.h1}">${escapeHtml(d.title)}</h1>
          ${d.description ? `<p class="mt-6 ${ui.lead}">${escapeHtml(d.description)}</p>` : ''}
          <p class="mt-3 text-[13px] text-[#465245]">Prices and facts checked ${formatDate(d.reviewed)}. <a href="/how-we-check" class="${link}">How we check</a></p>
          ${short ? `<div class="mt-8 rounded-[22px] border-l-0 bg-[#FFFFFF] p-6 shadow-[0_24px_50px_-36px_rgba(35,62,50,0.4)] ring-1 ring-[#EEF0E9]"><p class="${ui.mono}">The short answer</p><p id="short-answer" class="mt-3 text-pretty text-[17px] leading-relaxed text-[#263E34]">${escapeHtml(short.answer)}</p></div>` : ''}
          ${priceTable(guide)}
        </div>
        <!-- On wide screens the quote box sits beside the guide and stays in view while reading; on phones it follows the short answer. -->
        <aside id="guide-aside" aria-label="Get quotes" class="mt-10 min-w-0 max-w-2xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:pt-10">
          <div class="lg:sticky lg:top-6">
            ${spread({ src: (GUIDE_PHOTOS[d.service ?? ''] ?? GUIDES_PHOTO)[0], alt: (GUIDE_PHOTOS[d.service ?? ''] ?? GUIDES_PHOTO)[1], tag: d.kind === 'cost-guide' ? 'Know the fair price.' : 'Know before you book.', badge: KIND_LABEL[d.kind], caption: 'Plain English. A practical next step.', captionRight: `Updated ${formatDate(d.reviewed)}`, card: quoteBox(guide).replace(`class="mt-8 ${ui.tint} p-6 sm:p-7"`, `class="${ui.card} p-6 sm:p-7"`) })}
            ${regsCallout(guide)}
          </div>
        </aside>
        <div class="min-w-0 max-w-2xl lg:col-start-1">
          <div class="mt-10">${articleHtml(guide.body)}</div>
          ${paperworkSection(guide.slug)}
          ${nearYou(guide)}
          ${faqSection(shownGuide)}
        </div>
      </article>
      ${related(guide, all)}`

  return homeScale(renderPage(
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
          publisher: { '@type': 'Organization', name: 'Hobwell', url: origin, logo: { '@type': 'ImageObject', url: `${origin}/hobwell/icons/logo-512.png?v=2` } },
        },
        ...(faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }] : []),
      ],
    },
    body,
  ))
}

// Cost guides are grouped by the kind of job, so a reader scans a few short lists instead of one long one. Groups
// follow each guide's Hobwell service; a guide whose service isn't listed falls into "Other jobs".
const COST_GROUPS: { title: string; services: string[] }[] = [
  { title: 'Heating & cooling', services: ['Heating', 'Air conditioning / HVAC'] },
  { title: 'Electrics', services: ['Electrical'] },
  { title: 'Roof, garden & outside', services: ['Roof & driveway cleaning', 'Roofing & driveways', 'Tree removal', 'Gardening'] },
  { title: 'Building & renovation', services: ['Building & extensions'] },
  { title: 'Money & paperwork', services: ['Accounting & tax'] },
]

/** The job a cost guide is about, from its "How much does … cost" title: "Boiler service", "Full house rewire". */
function jobName(guide: Guide) {
  const m = /^How much (?:does|do|is) (?:(?:a|an|the) )?(.+?) cost\b/i.exec(guide.data.title)
  const name = m ? m[1] : guide.data.title.replace(/\s*\(\d{4}\)\s*$/, '')
  return /^[a-z]/.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : name
}

/** The overall typical price for a cost guide's job, from the rows that are whole-job totals (not per-unit extras). */
function typicalPrice(guide: Guide) {
  const totals = guide.data.priceTable.filter(r => !r.unit)
  if (!totals.length) return ''
  const low = Math.min(...totals.map(r => r.low))
  const high = Math.max(...totals.map(r => r.high))
  return low === high ? pounds(low) : `${pounds(low)}–${pounds(high)}`
}

/** The cost guides and checklists, for the /guides page. */
export async function guideListHtml() {
  const all = await publishedGuides()
  if (!all.length) return ''
  const byName = (a: Guide, b: Guide) => jobName(a).localeCompare(jobName(b), 'en-GB')
  const costs = all.filter(g => g.data.kind === 'cost-guide')
  const checklists = all.filter(g => g.data.kind === 'checklist')

  // The year and "prices checked" date come from the guides themselves, so they move on as guides are re-reviewed.
  const latestReview = costs.map(g => g.data.reviewed).sort().at(-1) ?? ''
  const year = latestReview.slice(0, 4)

  const known = new Set(COST_GROUPS.flatMap(g => g.services))
  const groups = [
    ...COST_GROUPS.map(group => ({ title: group.title, guides: costs.filter(g => group.services.includes(g.data.service ?? '')) })),
    { title: 'Other jobs', guides: costs.filter(g => !known.has(g.data.service ?? '')) },
  ].filter(group => group.guides.length)

  const costRow = (g: Guide) => {
    const name = jobName(g)
    const price = typicalPrice(g)
    // What the search matches: the job, its trade and its tags, so "plumber", "roof" or "landlord" all find it.
    const terms = [name, g.data.tradePlural ?? '', g.data.service ?? '', ...g.data.tags].join(' ').toLowerCase()
    return `<li data-guide-terms="${escapeHtml(terms)}" class="border-t border-[#EEF0E9] first:border-t-0"><a href="/guides/${g.slug}" class="group flex items-baseline justify-between gap-4 py-3"><span class="text-[15px] leading-snug text-[#263E34] decoration-[#929E73] underline-offset-4 group-hover:underline">${escapeHtml(name)}</span><span class="flex shrink-0 items-baseline gap-2">${price ? `<span class="text-sm tabular-nums text-[#465245]">${escapeHtml(price)}</span>` : ''}<i data-lucide="arrow-right" class="text-[#929E73] transition group-hover:translate-x-0.5" style="width:15px;height:15px" aria-hidden="true"></i></span></a></li>`
  }

  const checklistRow = (g: Guide) =>
    `<li class="border-t border-[#EEF0E9] first:border-t-0 lg:[&:nth-child(2)]:border-t-0"><a href="/guides/${g.slug}" class="group flex items-baseline justify-between gap-4 py-3"><span class="text-[15px] leading-snug text-[#263E34] decoration-[#929E73] underline-offset-4 group-hover:underline">${escapeHtml(g.data.title.replace(/\s*\(\d{4}\)\s*$/, ''))}</span><i data-lucide="arrow-right" class="shrink-0 text-[#929E73] transition group-hover:translate-x-0.5" style="width:15px;height:15px" aria-hidden="true"></i></a></li>`

  return `
        <section id="cost-guides" aria-labelledby="cost-guides-title" class="scroll-mt-6 py-10">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div class="max-w-xl">
              ${label('Cost guides')}
              <h2 id="cost-guides-title" class="mt-4 ${ui.h2}">UK cost guides${year ? ` ${year}` : ''}</h2>
              <p class="mt-3 ${ui.body}">What common jobs typically cost${year ? ` in ${year}` : ''}. Open one for what a fair quote includes, and quotes from checked local professionals.</p>
              ${latestReview ? `<p class="mt-2 inline-flex items-center gap-1.5 text-sm text-[#5E6A45]"><i data-lucide="calendar-check" class="shrink-0" style="width:15px;height:15px" aria-hidden="true"></i>Prices checked ${escapeHtml(formatDate(latestReview))}</p>` : ''}
            </div>
            <div class="w-full lg:max-w-sm">
              <label for="cost-search" class="sr-only">Search the cost guides</label>
              <div class="flex items-center gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-3.5 shadow-[0_18px_40px_-24px_rgba(35,62,50,0.35)] transition focus-within:border-[#929E73] focus-within:ring-4 focus-within:ring-[#DDE2D5]/60">
                <i data-lucide="search" class="shrink-0 text-[#929E73]" style="width:16px;height:16px" aria-hidden="true"></i>
                <input id="cost-search" type="search" autocomplete="off" placeholder="Search, e.g. boiler, roof, landlord" class="w-full bg-transparent text-[15px] text-[#263E34] placeholder:text-[#465245]/70 focus:outline-none">
              </div>
            </div>
          </div>
          <div id="guide-groups" class="mt-10 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            ${groups
              .map(
                group => `<div data-guide-group class="${ui.card} p-6 sm:p-7">
              <h3 class="flex items-center justify-between gap-3 border-b border-[#EEF0E9] pb-4 ${ui.mono}"><span>${escapeHtml(group.title)}</span><span>${group.guides.length}</span></h3>
              <ul class="mt-1">${[...group.guides].sort(byName).map(costRow).join('')}</ul>
            </div>`,
              )
              .join('\n            ')}
          </div>
          <p id="cost-search-empty" hidden class="mt-8 text-[15px] leading-relaxed text-[#465245]">No cost guide for that yet. <a href="/brief" class="${link}">Describe the job</a> and checked local professionals will quote the real price.</p>
          <p id="cost-search-status" class="sr-only" role="status" aria-live="polite"></p>
          ${
            checklists.length
              ? `<div class="mt-16">
            ${label('Checklists')}
            <h2 class="mt-4 ${ui.h2}">Before you hire</h2>
            <p class="mt-3 ${ui.body}">Checklists for the days before you choose someone.</p>
            <ul class="mt-8 grid ${ui.card} px-6 py-2 sm:px-8 lg:grid-cols-2 lg:gap-x-12">${checklists.map(checklistRow).join('')}</ul>
          </div>`
              : ''
          }
          <script>
            (() => {
              const input = document.getElementById('cost-search');
              if (!input) return;
              const groups = [...document.querySelectorAll('[data-guide-group]')];
              const empty = document.getElementById('cost-search-empty');
              const status = document.getElementById('cost-search-status');
              const filter = () => {
                const words = input.value.toLowerCase().split(/\\s+/).filter(Boolean);
                let shown = 0;
                for (const group of groups) {
                  let inGroup = 0;
                  for (const row of group.querySelectorAll('[data-guide-terms]')) {
                    const match = words.every(w => row.dataset.guideTerms.includes(w));
                    row.hidden = !match;
                    if (match) inGroup++;
                  }
                  group.hidden = inGroup === 0;
                  shown += inGroup;
                }
                empty.hidden = shown > 0;
                status.textContent = words.length ? shown + (shown === 1 ? ' cost guide matches' : ' cost guides match') : '';
              };
              input.addEventListener('input', filter);
            })();
          </script>
        </section>`
}
