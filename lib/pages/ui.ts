import 'server-only'
import { escapeHtml } from '@/lib/page-template'

// The homepage's design language as small building blocks, so server-built pages (costs, guides, towns) match it
// exactly: a monospace label with a sage dot, large medium-weight Plus Jakarta Sans headings, soft white cards with a deep
// shadow, and dark green buttons with rounded corners.

export const ui = {
  h1: "font-['Plus_Jakarta_Sans'] text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-balance text-[#263E34] sm:text-5xl lg:text-[3.4rem]",
  // For pages whose titles run long (a job, a guide): a step smaller, so a title stays at two or three lines.
  h1Page: "font-['Plus_Jakarta_Sans'] text-[2rem] font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[#263E34] sm:text-[2.6rem] lg:text-[2.85rem]",
  h2: "font-['Plus_Jakarta_Sans'] text-2xl font-medium leading-[1.12] tracking-[-0.02em] text-balance text-[#263E34] sm:text-[2rem]",
  h3: "font-['Plus_Jakarta_Sans'] text-lg font-medium leading-snug tracking-[-0.01em] text-[#263E34]",
  lead: 'text-lg leading-relaxed text-[#465245] text-pretty',
  body: 'text-[15px] leading-relaxed text-[#465245]',
  card: 'rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)]',
  tint: 'rounded-[28px] bg-[#F0F3E9]',
  button: 'inline-flex h-11 items-center gap-2 rounded-xl bg-[#244B3D] px-5 text-[15px] text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2',
  quiet: 'inline-flex h-11 items-center gap-2 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 text-[15px] text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]',
  link: 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4 hover:decoration-[#244B3D]',
  // A list of link rows in a card: the item carries the dividing line, the link fills the row. No underline at rest
  // (the row reads as a link, with its price or arrow), a clear one on hover and keyboard focus.
  rowItem: 'border-t border-[#EEF0E9] first:border-t-0',
  row: 'group flex items-baseline justify-between gap-4 rounded-lg py-3 text-[15px] text-[#263E34] outline-none focus-visible:ring-2 focus-visible:ring-[#929E73]',
  rowLink: 'decoration-[#929E73] underline-offset-4 group-hover:underline group-focus-visible:underline',
  mono: 'font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]',
}

/** The section label: small spaced-out capitals with a sage dot, like the homepage's "AN EXAMPLE JOB RECORD". */
export const label = (text: string, extra = '') =>
  `<p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245] ${extra}"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span>${escapeHtml(text)}</p>`

/**
 * One section of a page, always the same shape, so a reader learns it once: on the left, a label saying what kind
 * of information this is, a heading, and one sentence on what it's for (it stays in view while the right side
 * scrolls); on the right, the content itself. `title` and `purpose` are plain text; `extra` and `body` are HTML.
 */
export function block(o: { id: string; label: string; title: string; purpose: string; body: string; extra?: string }) {
  return `
      <section id="${o.id}" aria-labelledby="${o.id}-title" class="scroll-mt-8 grid gap-6 border-t border-[#E7EAE1] py-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <div class="lg:sticky lg:top-8 lg:self-start">
          ${label(o.label)}
          <h2 id="${o.id}-title" class="mt-4 ${ui.h2}">${escapeHtml(o.title)}</h2>
          <p class="mt-3 ${ui.body}">${escapeHtml(o.purpose)}</p>
          ${o.extra ?? ''}
        </div>
        <div class="min-w-0">${o.body}</div>
      </section>`
}

/**
 * The opening spread: a photo card with a dark tag, a place tag and a green caption strip, overlapped by a white card,
 * the same composition as the homepage's photo and job record. Each page brings its own photo and card, so every
 * page opens the same way yet looks its own. `card` is HTML; the rest is plain text.
 */
export function spread(o: { src: string; alt: string; tag: string; badge?: string; caption: string; captionRight?: string; card: string }) {
  return `
        <div class="hb-spread relative isolate mx-auto w-full min-w-0 max-w-[34rem] lg:mr-0 lg:max-w-[31rem]">
          <figure class="relative overflow-hidden rounded-[28px] bg-[#244B3D] shadow-[0_30px_60px_-34px_rgba(35,62,50,0.55)]">
            <div class="relative">
              <img src="${escapeHtml(o.src)}" alt="${escapeHtml(o.alt)}" width="1200" height="900" class="aspect-[16/10] w-full object-cover" fetchpriority="high" decoding="async">
              <span class="absolute left-4 top-4 rounded-xl bg-[#244B3D]/90 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFFFFF] backdrop-blur-sm">${escapeHtml(o.tag)}</span>
              ${o.badge ? `<span class="absolute bottom-4 right-4 rounded-full bg-[#FAF9F6]/90 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#263E34] backdrop-blur-sm">${escapeHtml(o.badge)}</span>` : ''}
            </div>
            <figcaption class="flex items-center justify-between gap-4 px-6 pb-14 pt-3 text-sm text-[#E7ECE2]">
              <span>${escapeHtml(o.caption)}</span>
              ${o.captionRight ? `<span class="tabular-nums">${escapeHtml(o.captionRight)}</span>` : ''}
            </figcaption>
          </figure>
          <div class="hb-spread-card relative z-10 -mt-10 ml-5 sm:ml-10">${o.card}</div>
        </div>`
}

/** Shows a server-built page at the homepage's scale on laptops and desktops (site-nav.css, data-scale="home"). */
export const homeScale = (html: string) => html.replace('<html lang="en"', '<html lang="en" data-scale="home"')

/** "On this page": every section at a glance, right under the intro, so a reader knows what's coming. */
export function onThisPage(items: [id: string, name: string][]) {
  if (items.length < 2) return ''
  return `
      <nav aria-label="On this page" class="flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-[#E7EAE1] py-6">
        <span class="mr-2 ${ui.mono}">On this page</span>
        ${items.map(([id, name]) => `<a href="#${id}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-4 py-2 text-sm text-[#263E34] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${escapeHtml(name)}</a>`).join('')}
      </nav>`
}

/** A card's header strip: two monospace labels either side of a light rule, like the record card's "AN EXAMPLE JOB RECORD · JUNE 2026". */
export const cardHead = (left: string, right = '') =>
  // The right-hand label is supporting detail: on narrow screens it's hidden so the main label stays on one line.
  `<div class="flex items-center justify-between gap-3 border-b border-[#EEF0E9] pb-4 ${ui.mono}"><span>${escapeHtml(left)}</span>${right ? `<span class="hidden text-right tabular-nums sm:inline">${escapeHtml(right)}</span>` : ''}</div>`
