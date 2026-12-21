import 'server-only'
import type { NeighbourView } from '@/lib/neighbour-links'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'

// /n/<token>: the link a customer shares with their street. Shows the business, its checks and the visit day,
// and lets a neighbour in the same postcode district ask for a visit. Never shows anything about the customer.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const field = 'mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })

function checks(v: NeighbourView) {
  const b = v.business
  const rows = b.credentials
    .map(c => `<li class="flex items-start gap-3 py-2.5">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(c.label)}${c.scheme ? ` <span class="text-sm text-[#5E6A5B]">· ${escapeHtml(c.scheme)}</span>` : ''}</span></li>`)
    .join('')
  const company = b.companyNumber
    ? `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#5E6A5B]">${icon('building-2', 16, 'text-[#929E73]')}Limited company ${escapeHtml(b.companyNumber)} · <a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">Companies House check</a></p>`
    : ''
  const record = b.recordId ? `<p class="mt-3 text-[15px]"><a href="/r/${encodeURIComponent(b.recordId)}" class="${link}">See their public Hobwell record</a></p>` : ''
  return `
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 18, 'text-[#244B3D]')}Checked by Hobwell</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5]">${rows || '<li class="py-2.5 text-[15px] text-[#5E6A5B]">No current checks.</li>'}</ul>
          ${company}${record}
        </aside>`
}

function form(v: NeighbourView) {
  if (v.state === 'passed') return `<p class="text-[15px] leading-relaxed text-[#263E34]">This visit has already happened, so it isn’t taking requests any more.</p>`
  if (v.state === 'withdrawn') return `<p class="text-[15px] leading-relaxed text-[#263E34]">This visit is no longer going ahead.</p>`
  if (v.state === 'full') return `<p class="text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(v.business.name)} has had as many requests for this day as it can take.</p>`
  return `
          <form id="neighbour-form" novalidate class="grid gap-4 sm:grid-cols-2">
            <h2 class="text-lg font-normal tracking-tight sm:col-span-2">Ask for a visit the same day</h2>
            <div><label for="n-name" class="text-sm text-[#5E6A5B]">Your name</label><input id="n-name" type="text" required maxlength="80" autocomplete="name" class="${field}"></div>
            <div><label for="n-postcode" class="text-sm text-[#5E6A5B]">Your postcode</label><input id="n-postcode" type="text" required maxlength="10" autocomplete="postal-code" aria-describedby="n-postcode-help" class="${field} uppercase"><p id="n-postcode-help" class="mt-1.5 text-xs text-[#5E6A5B]">Must be in ${escapeHtml(v.area)}.</p></div>
            <div><label for="n-email" class="text-sm text-[#5E6A5B]">Email</label><input id="n-email" type="email" required maxlength="254" autocomplete="email" class="${field}"></div>
            <div><label for="n-phone" class="text-sm text-[#5E6A5B]">Phone (optional)</label><input id="n-phone" type="tel" maxlength="20" autocomplete="tel" class="${field}"></div>
            <div class="sm:col-span-2"><label for="n-note" class="text-sm text-[#5E6A5B]">What needs doing (optional)</label><textarea id="n-note" rows="3" maxlength="500" class="${field} leading-relaxed"></textarea></div>
            <div class="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
              <button type="submit" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60">Send my request</button>
              <p id="n-status" role="status" class="text-sm text-[#5E6A5B]"></p>
            </div>
            <p class="text-xs leading-relaxed text-[#5E6A5B] sm:col-span-2">Your details go only to ${escapeHtml(v.business.name)}, so they can get in touch and give you a price. You agree the job and pay them directly. <a href="/privacy#neighbour-links" class="${link}">Privacy</a></p>
          </form>`
}

export async function neighbourPage(v: NeighbourView, origin: string) {
  const template = await loadTemplate('town')
  const name = escapeHtml(v.business.name)
  const when = v.thisWeek ? `already in ${escapeHtml(v.area)} this week, on ${escapeHtml(day(v.visitOn))}` : `booked to be in ${escapeHtml(v.area)} on ${escapeHtml(day(v.visitOn))}`
  const offer = v.discount
    ? `<p class="mt-4 inline-flex items-center gap-2 rounded-full bg-[#F0F3E9] px-4 py-2 text-sm text-[#244B3D]">${icon('tag', 16)}${name} is offering neighbours ${v.discount}% off if you book for the same day</p>`
    : ''
  const body = `
      <div class="grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <article aria-labelledby="n-title" class="flex flex-col gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Shared by a neighbour</p>
            <h1 id="n-title" class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${name} is ${when}</h1>
            <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">A neighbour of yours booked them for “${escapeHtml(v.job)}”. If you need the same done, or something similar, you can ask them to call in on the same day.</p>
            ${offer}
          </div>
          <div id="n-actions" class="border-t border-[#DDE2D5] pt-6">${form(v)}</div>
        </article>
        ${checks(v)}
      </div>
      <script id="n-data" type="application/json">${safeJson({ token: v.token, area: v.area })}</script>
      <script>
        (() => {
          const form = document.getElementById('neighbour-form');
          if (!form) return;
          const data = JSON.parse(document.getElementById('n-data').textContent);
          const status = document.getElementById('n-status');
          const value = id => document.getElementById(id).value.trim();
          const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Please refresh the page and try again.', 'other-area': 'This visit is only for postcodes in ' + data.area + '.', 'bad-postcode': 'Enter your full postcode, like ' + data.area + ' 1AB.', 'bad-email': 'Enter a valid email address.', 'bad-name': 'Enter your name.', 'bad-phone': 'Check your phone number.', 'own-email': 'That’s the business’s own email.', passed: 'This visit has already happened.', full: 'This visit isn’t taking more requests.', 'rate-limited': 'Too many requests just now. Please try again later.' };
          form.addEventListener('submit', async event => {
            event.preventDefault();
            const postcode = value('n-postcode').toUpperCase();
            if (value('n-name').length < 2) { status.textContent = ERRORS['bad-name']; return; }
            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(value('n-email'))) { status.textContent = ERRORS['bad-email']; return; }
            const outward = (postcode.match(/^([A-Z]{1,2}\\d[A-Z\\d]?)\\s*\\d[A-Z]{2}$/) || [])[1];
            if (!outward) { status.textContent = ERRORS['bad-postcode']; return; }
            if (outward !== data.area) { status.textContent = ERRORS['other-area']; return; }
            const button = form.querySelector('button[type=submit]');
            button.disabled = true;
            status.textContent = 'Sending…';
            try {
              const res = await fetch('/api/neighbours', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: data.token, name: value('n-name'), email: value('n-email'), phone: value('n-phone'), postcode, note: value('n-note') }) });
              const body = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Please try again.');
              form.replaceChildren(Object.assign(document.createElement('p'), { className: 'text-[15px] leading-relaxed text-[#263E34]', textContent: 'Sent. They’ll be in touch to arrange it and give you a price.' }));
            } catch (error) { status.textContent = error.message; button.disabled = false; }
          });
        })();
      </script>`

  return renderPage(
    template,
    { title: `${v.business.name} is visiting ${v.area} — Hobwell`, description: `${v.business.name} is booked to visit ${v.area}. Ask them to call in the same day.`, url: `${origin}/n/${v.token}`, noindex: true },
    body,
  )
}
