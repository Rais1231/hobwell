import 'server-only'
import { publishedUpdates } from '@/lib/cms'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'

// /new: "What's new on Hobwell". The newest checks and tools, each saying what changed, why it helps and where to
// find it. Entries live in .v0-cms/updates and are edited in the v0-cms dashboard; spotlight ones are pinned on top.

type Update = Awaited<ReturnType<typeof publishedUpdates>>[number]

const ARROW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" class="shrink-0"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" d="M4 12h16m-6 6 6-6-6-6"/></svg>'

const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
// Written out in full so the style build sees each class.
const SPOTLIGHT_COLS = ['', 'md:grid-cols-1', 'md:grid-cols-2', 'md:grid-cols-3']
const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function spotlightCard(u: Update) {
  const d = u.data
  return `
          <article class="flex flex-col rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:p-7">
            <div class="flex items-center justify-between gap-3">
              <span class="rounded-full bg-[#C8A75A] px-3 py-1 text-xs font-medium text-[#0A1912]">New${d.date ? ` · ${escapeHtml(shortDate(d.date))}` : ''}</span>
              <span class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]">For ${escapeHtml(d.audience.toLowerCase())}</span>
            </div>
            <h2 class="mt-5 font-['Plus_Jakarta_Sans'] text-2xl font-medium leading-tight tracking-[-0.02em] text-[#263E34] text-balance">${escapeHtml(d.title)}</h2>
            ${d.description ? `<p class="mt-3 text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(d.description)}</p>` : ''}
            <p class="mt-3 text-[15px] leading-relaxed text-[#465245]"><span class="font-medium text-[#263E34]">Why it helps:</span> ${escapeHtml(d.benefit)}</p>
            <div class="mt-auto pt-6"><a href="${escapeHtml(d.link)}" class="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-[#244B3D] px-5 text-[15px] font-medium text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${escapeHtml(d.linkLabel)}${ARROW}</a></div>
          </article>`
}

function timelineItem(u: Update) {
  const d = u.data
  return `
              <li data-audience="${escapeHtml(d.audience)}" class="grid gap-3 border-t border-[#DDE2D5] py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-8">
                <div class="min-w-0">
                  <p class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]">For ${escapeHtml(d.audience.toLowerCase())}</p>
                  <h3 class="mt-2 font-['Plus_Jakarta_Sans'] text-xl font-medium tracking-[-0.01em] text-[#263E34]">${escapeHtml(d.title)}</h3>
                  ${d.description ? `<p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(d.description)}</p>` : ''}
                  <p class="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#465245]"><span class="font-medium text-[#263E34]">Why it helps:</span> ${escapeHtml(d.benefit)}</p>
                </div>
                <a href="${escapeHtml(d.link)}" class="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-[#244B3D] bg-[#FFFFFF] px-4 text-[15px] font-medium text-[#244B3D] transition hover:bg-[#F0F3E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${escapeHtml(d.linkLabel)}${ARROW}</a>
              </li>`
}

/** Everything that isn't pinned, grouped by the day it was added, newest first. */
function timeline(updates: Update[]) {
  const groups = new Map<string, Update[]>()
  for (const u of updates) {
    const key = u.data.date ?? ''
    groups.set(key, [...(groups.get(key) ?? []), u])
  }
  return [...groups.entries()]
    .map(([date, items]) => `
          <section data-day aria-labelledby="day-${escapeHtml(date || 'undated')}" class="grid gap-2 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
            <h2 id="day-${escapeHtml(date || 'undated')}" class="pt-6 font-['Plus_Jakarta_Sans'] text-lg font-medium text-[#263E34] lg:sticky lg:top-6 lg:self-start">${date ? escapeHtml(longDate(date)) : 'Also on Hobwell'}</h2>
            <ul class="flex flex-col">${items.map(timelineItem).join('')}
            </ul>
          </section>`)
    .join('')
}

export async function whatsNewPage(origin: string) {
  const [template, updates] = await Promise.all([loadTemplate('town'), publishedUpdates()])
  const pinned = updates.filter(u => u.data.spotlight).slice(0, 3)
  const rest = updates.filter(u => !pinned.includes(u))
  const audiences = [...new Set(updates.map(u => u.data.audience))]
  const filters = audiences.length > 1
    ? `<div role="group" aria-label="Show updates for" class="flex flex-wrap items-center gap-2">
          <span class="mr-1 text-sm text-[#465245]">Show:</span>
          ${['All', ...audiences].map((a, i) => `<button type="button" data-filter="${escapeHtml(a)}" aria-pressed="${i === 0}" class="rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-4 py-1.5 text-sm font-medium text-[#263E34] transition hover:border-[#244B3D] aria-pressed:border-[#244B3D] aria-pressed:bg-[#244B3D] aria-pressed:text-[#FFFFFF]">${a === 'All' ? 'Everything' : escapeHtml(a)}</button>`).join('')}
        </div>`
    : ''

  const body = `
      <div class="flex flex-col gap-12 py-10">
        <header class="max-w-3xl">
          <p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#C8A75A]"></span>What’s new</p>
          <h1 class="mt-4 font-['Plus_Jakarta_Sans'] text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-[#263E34] text-balance sm:text-5xl">New on Hobwell, and worth knowing about.</h1>
          <p class="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#465245] text-pretty">The newest checks and tools for the job ahead. Each one says what it does, why it helps, and where to find it. All free.</p>
        </header>
        ${pinned.length ? `<section aria-label="Featured" class="grid gap-5 ${SPOTLIGHT_COLS[pinned.length]}">${pinned.map(spotlightCard).join('')}
        </section>` : ''}
        ${rest.length ? `<div class="flex flex-col gap-6">
          <div class="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE2D5] pb-5">
            <h2 class="font-['Plus_Jakarta_Sans'] text-3xl font-medium tracking-[-0.02em] text-[#263E34]">Everything, newest first</h2>
            ${filters}
          </div>
          <div class="flex flex-col gap-4">${timeline(rest)}
          </div>
          <p data-empty hidden class="rounded-2xl bg-[#F0F3E9] p-5 text-[15px] text-[#263E34]">Nothing else here for that yet. Try <button type="button" data-filter="All" class="font-medium text-[#244B3D] underline decoration-[#929E73] underline-offset-4">everything</button>.</p>
        </div>` : ''}
        <p class="text-[15px] text-[#465245]">Looking for something else? <a href="/tools" class="font-medium text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See all the free tools</a>.</p>
      </div>
      <script>
        (() => {
          const buttons = [...document.querySelectorAll('[data-filter]')];
          const show = which => {
            buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === which && b.closest('[role="group"]') !== null)));
            document.querySelectorAll('li[data-audience]').forEach(el => { el.hidden = which !== 'All' && el.dataset.audience !== which; });
            let visible = 0;
            document.querySelectorAll('[data-day]').forEach(day => {
              const any = [...day.querySelectorAll('li[data-audience]')].some(li => !li.hidden);
              day.hidden = !any;
              if (any) visible++;
            });
            const empty = document.querySelector('[data-empty]');
            if (empty) empty.hidden = visible > 0;
          };
          buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.filter)));
        })();
      </script>`

  return renderPage(
    template,
    {
      title: 'What’s new on Hobwell: the newest checks and tools — Hobwell',
      description: 'The newest free checks and tools on Hobwell, and the ones worth knowing about: what each does, why it helps, and where to find it.',
      url: `${origin}/new`,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'What’s new', item: `${origin}/new` },
          ],
        },
      ],
    },
    body,
  )
}
