import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import type { OfferView } from '@/lib/slots'

// /slot/<token>: a homeowner's private link to a free slot a checked professional offered for their open brief.
// Shows the business and its checks, the slot, any discount off their quote, and one action: ask them to quote.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4'
const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#1E4A3E] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#16302A] disabled:opacity-60'

const STATE: Record<string, string> = {
  asked: 'Done: they’ve been asked to quote on your brief. Their quote will appear in your account alongside any others.',
  withdrawn: 'This slot has been taken. Your brief is still open, and other checked professionals can still quote.',
  past: 'This slot has passed. Your brief is still open for quotes.',
  'brief-closed': 'Your brief isn’t taking new quotes any more, so there’s nothing to do here.',
}

export async function slotPage(view: OfferView, origin: string) {
  const template = await loadTemplate('town')
  const b = view.business
  const checks = b.credentials.length
    ? b.credentials.map(c => `<li class="flex items-start gap-2.5 py-2">${icon('check', 16, 'mt-0.5 text-[#1E4A3E]')}<span class="text-[15px] text-[#1E4A3E]">${escapeHtml(c.label)}${c.scheme ? ` <span class="text-sm text-[#5C6B65]">· ${escapeHtml(c.scheme)}</span>` : ''}</span></li>`).join('')
    : '<li class="py-2 text-[15px] text-[#5C6B65]">No current checks.</li>'
  const action = view.state === 'open'
    ? `<button type="button" id="slot-ask" class="${button}">${icon('send', 16)}Ask them to quote</button>
       <p class="text-sm leading-relaxed text-[#5C6B65]">They’ll quote through Hobwell like everyone else on your brief. Nothing is booked until you choose, and you can still choose someone else.</p>`
    : `<p class="text-[15px] leading-relaxed text-[#1E4A3E]">${STATE[view.state] ?? STATE.withdrawn}</p>`

  const body = `
      <div class="grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <article aria-labelledby="slot-title" class="flex flex-col gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5C6B65]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>Free slot for your brief</p>
            <h1 id="slot-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-4xl">${escapeHtml(b.name)} is free ${escapeHtml(view.when)}</h1>
            <p class="mt-2 text-sm text-[#5C6B65]">${escapeHtml(b.trade)} · for “${escapeHtml(view.briefTitle)}”</p>
          </div>
          ${view.discount ? `<div class="rounded-2xl bg-[#1E4A3E] p-5 text-[#FBF1DE] sm:p-6"><p class="text-3xl font-normal tracking-tight text-[#FFFFFF]">${view.discount}% off their quote</p><p class="mt-2 text-sm">For a job booked into this slot. It comes off the price they quote you on Hobwell.</p></div>` : ''}
          <div id="slot-actions" class="flex flex-col gap-3 border-t border-[#EADFC6] pt-6">
            ${action}
            <p id="slot-status" role="status" class="text-sm text-[#5C6B65]"></p>
          </div>
        </article>
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] flex items-center gap-2 text-lg font-bold tracking-[-0.01em]">${icon('badge-check', 18, 'text-[#1E4A3E]')}Checked by Hobwell</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#EADFC6]">${checks}</ul>
          ${b.companyNumber ? `<p class="mt-4 text-[15px]"><a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">Companies House check for company ${escapeHtml(b.companyNumber)}</a></p>` : ''}
          ${b.recordId ? `<p class="mt-3 text-[15px]"><a href="/r/${encodeURIComponent(b.recordId)}" class="${link}">See their public Hobwell record</a></p>` : ''}
        </aside>
      </div>
      <script id="slot-data" type="application/json">${safeJson({ token: view.token })}</script>
      <script>
        (() => {
          const button = document.getElementById('slot-ask');
          if (!button) return;
          const status = document.getElementById('slot-status');
          const { token } = JSON.parse(document.getElementById('slot-data').textContent);
          const ERRORS = { 'slot-gone': 'This slot has just been taken. Your brief is still open for other quotes.', 'brief-full': 'Your brief already has three professionals quoting, so we can’t add another.', 'brief-closed': 'Your brief isn’t taking new quotes any more.', 'not-qualified': 'They can no longer take this job, so we haven’t added them.', 'rate-limited': 'Too many tries just now. Please wait a few minutes.' };
          button.addEventListener('click', async () => {
            button.disabled = true;
            status.textContent = 'Asking them…';
            try {
              const res = await fetch('/api/slots/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
              const body = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(ERRORS[body.error] || 'That didn’t work. Please try again.');
              button.remove();
              status.textContent = 'Done: they’ve been asked to quote. Their quote will appear in your account alongside any others.';
            } catch (error) { status.textContent = error.message; button.disabled = false; }
          });
        })();
      </script>`

  return renderPage(template, { title: `${b.name} is free ${view.when} — Hobwell`, description: `A free slot from ${b.name} for your Hobwell brief.`, url: `${origin}/slot/${view.token}`, noindex: true }, body)
}
