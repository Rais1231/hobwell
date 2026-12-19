import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import type { SignoffView } from '@/lib/signoffs'

// /sign/<id>: a work sign-off record. Anyone with the link sees the job, the business and its checks, and the
// sign-off and warranty trail. The customer's own link (?t=) adds the "Sign off" button, or after signing, a way to
// report a problem during the warranty. Never shows the customer's email.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const field = 'mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'
const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60'
const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
const gbp = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function checks(v: SignoffView) {
  const b = v.business
  const rows = b.credentials
    .map(c => `<li class="flex items-start gap-3 py-2.5">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(c.label)}${c.scheme ? ` <span class="text-sm text-[#5E6A5B]">· ${escapeHtml(c.scheme)}</span>` : ''}</span></li>`)
    .join('')
  return `
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 18, 'text-[#244B3D]')}Checked by Hobwell</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5]">${rows || '<li class="py-2.5 text-[15px] text-[#5E6A5B]">No current checks yet.</li>'}</ul>
          ${b.companyNumber ? `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#5E6A5B]">${icon('building-2', 16, 'text-[#929E73]')}Limited company ${escapeHtml(b.companyNumber)} · <a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">Companies House check</a></p>` : ''}
          ${b.recordId ? `<p class="mt-3 text-[15px]"><a href="/r/${encodeURIComponent(b.recordId)}" class="${link}">See their public Hobwell record</a></p>` : ''}
        </aside>`
}

function trail(v: SignoffView) {
  const steps = [
    { done: true, text: `Finished on ${day(v.completedOn)}`, icon: 'hammer' },
    { done: Boolean(v.signedAt), text: v.signedAt ? `Signed off by the customer on ${day(v.signedAt)}` : 'Waiting for the customer to sign off', icon: 'pen-line' },
    ...v.events.map(e => (e.type === 'problem' ? { done: true, text: `Problem reported on ${day(e.at)}`, icon: 'triangle-alert' } : { done: true, text: `Put right on ${day(e.at)}`, icon: 'wrench' })),
    ...(v.problemAt && !v.putRightAt ? [{ done: false, text: 'Waiting to be put right', icon: 'wrench' }] : []),
  ]
  return `<ol class="flex flex-col gap-3">${steps.map(s => `<li class="flex items-center gap-3 text-[15px] ${s.done ? 'text-[#263E34]' : 'text-[#5E6A5B]'}"><span class="flex h-8 w-8 items-center justify-center rounded-full ${s.done ? 'bg-[#244B3D] text-[#FFFFFF]' : 'border border-[#DDE2D5] text-[#929E73]'}">${icon(s.icon, 15)}</span>${escapeHtml(s.text)}</li>`).join('')}</ol>`
}

function actions(v: SignoffView, customer: boolean) {
  const today = new Date().toISOString().slice(0, 10)
  const inWarranty = Boolean(v.warrantyUntil && v.warrantyUntil >= today)
  if (!v.signedAt && customer) {
    return `<section class="flex flex-col gap-3 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6"><h2 class="text-lg font-normal tracking-tight text-[#FFFFFF]">Happy with the work?</h2><p class="text-[15px] leading-relaxed">Only sign off if it’s finished and you’re happy with it. You’ll keep this record${v.warrantyUntil ? `, and can report a problem until ${day(v.warrantyUntil)}` : ''}.</p><div class="flex flex-wrap items-center gap-3"><button type="button" id="sign-off" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFFFFF] px-5 py-3 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] disabled:opacity-60">${icon('check', 16)}Sign off the work</button><p id="sign-status" role="status" class="text-sm"></p></div></section>`
  }
  if (!v.signedAt) {
    return `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">Are you the customer?</h2><p class="text-[15px] leading-relaxed text-[#263E34]">Sign off from your own inbox: you get a dated record of the work${v.warrantyUntil ? ' and its warranty' : ''}, and ${escapeHtml(v.business.name)} gets it counted on their public record.</p><form id="sign-ask" class="flex flex-col gap-3 sm:flex-row sm:items-end" novalidate><div class="flex-1"><label for="sign-email" class="text-sm text-[#5E6A5B]">Your email</label><input id="sign-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div><button type="submit" class="${button}">Email me a link to sign off</button></form><p id="sign-ask-status" role="status" class="text-sm text-[#5E6A5B]"></p></section>`
  }
  if (customer && inWarranty && !(v.problemAt && !v.putRightAt)) {
    return `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">Something not right?</h2><p class="text-[15px] leading-relaxed text-[#263E34]">Under the warranty, until ${day(v.warrantyUntil!)}, you can report a problem here. ${escapeHtml(v.business.name)} is emailed with your message and email address so they can arrange to put it right.</p><form id="problem-form" class="flex flex-col gap-3" novalidate><label for="problem-note" class="text-sm text-[#5E6A5B]">What’s wrong</label><textarea id="problem-note" rows="3" maxlength="1000" class="${field} leading-relaxed"></textarea><button type="submit" class="${button}">${icon('triangle-alert', 16)}Report a problem</button></form><p id="problem-status" role="status" class="text-sm text-[#5E6A5B]"></p></section>`
  }
  return ''
}

export async function signoffPage(v: SignoffView, origin: string, token: string | null) {
  const template = await loadTemplate('town')
  const customer = Boolean(token)
  const body = `
      <div class="grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <article aria-labelledby="sign-title" class="flex flex-col gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Work and warranty record · ${escapeHtml(v.business.name)}</p>
            <h1 id="sign-title" class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(v.title)}</h1>
            <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-[#5E6A5B]"><span>Finished ${day(v.completedOn)}</span>${v.pricePence ? `<span>${gbp(v.pricePence)}</span>` : ''}<span>${v.warrantyUntil ? `Warranty until ${day(v.warrantyUntil)}` : 'No extra warranty; your legal rights apply'}</span></p>
            ${v.notes ? `<p class="mt-4 whitespace-pre-line rounded-xl bg-[#FFFFFF] p-4 text-[15px] leading-relaxed text-[#263E34] ring-1 ring-[#DDE2D5]">${escapeHtml(v.notes)}</p>` : ''}
          </div>
          ${actions(v, customer)}
          <section aria-labelledby="trail-title" class="flex flex-col gap-3 border-t border-[#DDE2D5] pt-6">
            <h2 id="trail-title" class="text-lg font-normal tracking-tight">The record</h2>
            ${trail(v)}
            <p class="text-sm text-[#5E6A5B]">Dates are recorded by Hobwell when each step happens and can’t be edited. The customer signs off from their own email address, which is never shown.</p>
          </section>
        </article>
        ${checks(v)}
      </div>
      <script id="sign-data" type="application/json">${safeJson({ id: v.id, token })}</script>
      <script>
        (() => {
          const data = JSON.parse(document.getElementById('sign-data').textContent);
          const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) })).catch(() => ({ ok: false, body: {} }));
          const ERRORS = { 'own-email': 'That’s the business’s own email. The customer signs off with theirs.', 'already-signed': 'This work has already been signed off.', 'bad-email': 'Enter a valid email address.', 'bad-note': 'Describe the problem in a sentence or more.', 'out-of-warranty': 'The warranty on this work has ended.', 'already-open': 'A problem is already open on this record.', expired: 'This link has expired. Ask for a new one on this page.', 'rate-limited': 'Too many requests just now. Please try again later.' };
          const ask = document.getElementById('sign-ask');
          ask?.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('sign-ask-status');
            const email = document.getElementById('sign-email').value.trim();
            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = ERRORS['bad-email']; return; }
            status.textContent = 'Sending…';
            const res = await post('/api/sign/request', { id: data.id, email });
            status.textContent = res.ok ? 'Check your inbox for a link to sign off. It works for 14 days.' : (ERRORS[res.body.error] || 'That didn’t work. Please try again.');
          });
          const sign = document.getElementById('sign-off');
          sign?.addEventListener('click', async () => {
            sign.disabled = true;
            const status = document.getElementById('sign-status');
            status.textContent = 'Signing off…';
            const res = await post('/api/sign/confirm', { token: data.token });
            if (res.ok) { location.reload(); return; }
            status.textContent = ERRORS[res.body.error] || 'That didn’t work. Please try again.';
            sign.disabled = false;
          });
          const problem = document.getElementById('problem-form');
          problem?.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('problem-status');
            const note = document.getElementById('problem-note').value.trim();
            if (note.length < 10) { status.textContent = ERRORS['bad-note']; return; }
            status.textContent = 'Sending…';
            const res = await post('/api/sign/problem', { token: data.token, note });
            if (res.ok) { location.reload(); return; }
            status.textContent = ERRORS[res.body.error] || 'That didn’t work. Please try again.';
          });
        })();
      </script>`
  return renderPage(template, { title: `${v.title}: work record from ${v.business.name} — Hobwell`, description: `Work and warranty record for ${v.title}, by ${v.business.name}.`, url: `${origin}/sign/${v.id}`, noindex: true }, body)
}
