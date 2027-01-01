import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import type { QuoteView } from '@/lib/shared-quotes'

// /q/<id>: a quote a tradesperson sent to their own customer. Private (never indexed), and deliberately without
// any "get other quotes" prompt, so a tradesperson can share it knowing Hobwell won't poach the customer.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const longDate = (iso: string | null) => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60'
const quiet = 'inline-flex w-fit items-center gap-2 rounded-full border border-[#DDE2D5] px-5 py-3 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9] disabled:opacity-60'

// 'sample' is the try-it preview on /join/try: nothing saved, nothing checked, no way to accept or download.
export type QuoteMode = { kind: 'view' } | { kind: 'accept'; token: string } | { kind: 'outcome'; token: string } | { kind: 'sample' }

function sampleChecks() {
  const rows = ['Photo ID', 'Public liability insurance', 'Gas Safe, NICEIC/NAPIT or your scheme, where the job needs it']
    .map(label => `<li class="flex items-start gap-3 py-2.5">${icon('circle-dashed', 16, 'mt-1 text-[#929E73]')}<span><span class="block text-[15px] text-[#263E34]">${escapeHtml(label)}</span><span class="block text-sm text-[#465245]">Shown here once Hobwell has checked it</span></span></li>`)
    .join('')
  return `
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-dashed border-[#929E73] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 18, 'text-[#929E73]')}What Hobwell checks</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5]">${rows}</ul>
          <p class="mt-4 text-xs leading-relaxed text-[#465245]">Nothing in this sample has been checked. Once you join and Hobwell checks your documents, each check shows here, with the date, on every quote you send.</p>
        </aside>`
}

function checks(quote: QuoteView) {
  const b = quote.business
  const rows = b.credentials
    .map(c => {
      const detail = [c.scheme ? escapeHtml(c.scheme) : null, c.checkedOn ? `checked ${escapeHtml(longDate(c.checkedOn) ?? '')}` : null, c.expiresOn ? `valid until ${escapeHtml(longDate(c.expiresOn) ?? '')}` : null].filter(Boolean).join(' · ')
      return `<li class="flex items-start gap-3 py-2.5">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${escapeHtml(c.label)}</span>${detail ? `<span class="block text-sm text-[#465245]">${detail}</span>` : ''}</span></li>`
    })
    .join('')
  const company = b.companyNumber
    ? b.companyBlocked
      ? `<p class="mt-4 flex items-start gap-2 rounded-xl bg-[#FAF0DF] p-3 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('info', 16, 'mt-1')}<span>Companies House shows company ${escapeHtml(b.companyNumber)} isn’t currently trading. <a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">See the company check</a> before you pay anything.</span></p>`
      : `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#465245]">${icon('building-2', 16, 'text-[#929E73]')}Limited company ${escapeHtml(b.companyNumber)} · <a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">Companies House check</a></p>`
    : ''
  const record = b.recordId
    ? `<p class="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]"><a href="/r/${encodeURIComponent(b.recordId)}" class="${link}">See their public Hobwell record</a><a href="/pay/${encodeURIComponent(b.recordId)}" class="${link}">Paying a deposit? Check their bank details first</a></p>`
    : ''
  return `
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 18, 'text-[#244B3D]')}Checked by Hobwell</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5]">${rows || '<li class="py-2.5 text-[15px] text-[#465245]">No current checks.</li>'}</ul>
          ${company}${record}
          <p class="mt-4 text-xs leading-relaxed text-[#465245]">Hobwell checks these against the official registers and documents. We don’t take payment for this job: you pay the business directly.</p>
        </aside>`
}

function actions(quote: QuoteView, mode: QuoteMode, origin: string) {
  const name = escapeHtml(quote.business.name)
  if (mode.kind === 'sample') {
    return `
          <p class="text-[15px] leading-relaxed text-[#263E34]">On a real quote, your customer accepts here with their email. They confirm from their inbox, then you get their email to arrange the job. Afterwards they say whether it was done as quoted, and a yes goes on your public record.</p>
          <p class="text-sm leading-relaxed text-[#465245]">Hobwell never adds a “get other quotes” prompt to your quote, and takes no fee for jobs you bring yourself.</p>`
  }
  if (mode.kind === 'accept') {
    if (quote.status !== 'pending_accept') return `<p class="text-[15px] text-[#465245]">This link has already been used or has expired.</p>`
    return `
          <p class="text-[15px] leading-relaxed text-[#263E34]">Confirm you accept this quote. We’ll tell ${name}, with the email you gave so they can get in touch.</p>
          <button type="button" data-step="confirm" class="${button}">${icon('check', 16)}Confirm I accept</button>`
  }
  if (mode.kind === 'outcome') {
    if (quote.status !== 'done') return `<p class="text-[15px] text-[#465245]">Thanks, this has already been answered.</p>`
    return `
          <p class="text-[15px] leading-relaxed text-[#263E34]">${name} says the job is finished. Was it done as quoted? Your answer goes on their record without your name or email.</p>
          <div class="flex flex-wrap gap-3">
            <button type="button" data-step="outcome" data-result="kept" class="${button}">${icon('check', 16)}Yes, done as quoted</button>
            <button type="button" data-step="outcome" data-result="problem" class="${quiet}">There was a problem</button>
          </div>`
  }
  const state: Record<string, string> = {
    expired: 'This quote has expired. Ask the business for an updated one.',
    withdrawn: 'The business has withdrawn this quote.',
    accepted: 'You’ve accepted this quote. The business has your email and will be in touch.',
    done: 'The business has marked this job done. Check your email to say how it went.',
    confirmed: 'Done as quoted, confirmed by the customer. Thank you.',
    problem: 'The customer reported a problem with this job.',
  }
  if (state[quote.status]) return `<p class="text-[15px] leading-relaxed text-[#263E34]">${state[quote.status]}</p>${shareBlock(quote, origin)}`
  return `
          <form id="accept-form" novalidate class="flex flex-col gap-3">
            <label for="accept-email" class="text-sm text-[#465245]">Happy with it? Accept with your email</label>
            <div class="flex flex-col gap-3 sm:flex-row">
              <input id="accept-email" type="email" required maxlength="254" autocomplete="email" class="min-w-0 flex-1 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60">
              <button type="submit" class="${button}">Accept quote</button>
            </div>
            <p class="text-xs leading-relaxed text-[#465245]">We’ll email you a link to confirm. Then we share your email with ${name} so they can arrange the job, and ask you afterwards how it went. Nothing else. <a href="/privacy#quote-links" class="${link}">Privacy</a></p>
          </form>`
}

/**
 * The customer's neighbour link, once the business has set the visit and while the day is still ahead. The
 * WhatsApp message only says "this week" when it really is within 7 days, and any discount is the business's own.
 */
function shareBlock(quote: QuoteView, origin: string) {
  const s = quote.share
  if (!s || !['accepted', 'done', 'confirmed'].includes(quote.status)) return ''
  const today = new Date().toISOString().slice(0, 10)
  if (s.visitOn < today) return ''
  const daysAway = Math.round((Date.parse(`${s.visitOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  const day = new Date(`${s.visitOn}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })
  const url = `${origin}${s.path}`
  const when = daysAway <= 7 ? `is already working in ${s.area} this week, on ${day}` : `is booked to be in ${s.area} on ${day}`
  const message = `${quote.business.name} ${when}.${s.discount ? ` They're offering neighbours ${s.discount}% off if you book for the same day.` : ''} Their checks and how to ask for a visit: ${url}`
  return `
          <section aria-labelledby="share-title" class="mt-2 flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5">
            <h2 id="share-title" class="text-lg font-normal tracking-tight">Your visit is on ${escapeHtml(day)}</h2>
            <p class="text-[15px] leading-relaxed text-[#263E34]">If neighbours in ${escapeHtml(s.area)} need the same done, share this link.${s.discount ? ` ${escapeHtml(quote.business.name)} is offering them ${s.discount}% off for the same day.` : ''} It shows the business and the day, never your name, address or price.</p>
            <div class="flex flex-wrap items-center gap-2">
              <input type="text" readonly value="${escapeHtml(url)}" aria-label="Your neighbour link" class="min-w-0 flex-1 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2 text-sm text-[#263E34] outline-none focus:border-[#929E73]">
              <button type="button" data-copy-share="${escapeHtml(url)}" class="${quiet} bg-[#FFFFFF]">${icon('copy', 16)}Copy</button>
              <a href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer" class="${button}">${icon('message-circle', 16)}Share on WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>
            </div>
          </section>`
}

export async function quotePage(quote: QuoteView, mode: QuoteMode, origin: string) {
  const template = await loadTemplate('town')
  const b = quote.business
  return renderPage(
    template,
    { title: `${quote.title}: quote from ${b.name} — Hobwell`, description: `A quote from ${b.name}, with the checks Hobwell has made.`, url: `${origin}/q/${quote.id}`, noindex: true },
    quoteBody(quote, mode, origin),
  )
}

/** The quote as the customer sees it, without the page around it, so /join/try can show a sample in its own page. */
export function quoteBody(quote: QuoteView, mode: QuoteMode, origin: string) {
  const b = quote.business
  const sample = mode.kind === 'sample'
  const details = quote.details ? `<p class="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(quote.details)}</p>` : ''
  const body = `
      <div class="grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <article aria-labelledby="quote-title" class="flex flex-col gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>A quote from ${escapeHtml(b.name)}</p>
            <h1 id="quote-title" class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(quote.title)}</h1>
            <p class="mt-2 text-sm text-[#465245]">${escapeHtml(b.trade)} · sent ${escapeHtml(longDate(quote.createdAt) ?? '')}</p>
          </div>
          <div class="rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6">
            <p class="text-sm">The price</p>
            <p class="mt-1 text-3xl font-normal tabular-nums tracking-tight text-[#FFFFFF]">${pounds(quote.pricePence)}</p>
            <p class="mt-2 text-sm">${quote.includesVat ? 'Including VAT, if they charge it' : 'Plus VAT'} · valid until ${escapeHtml(longDate(quote.validUntil) ?? '')}</p>
          </div>
          ${sample ? '' : `<a href="/q/${encodeURIComponent(quote.id)}/pdf?download" class="${quiet} -mt-2">${icon('file-down', 16)}Download as PDF</a>`}
          ${details}
          <p id="clear-quote" hidden="" class="mt-4 flex items-start gap-2 rounded-xl bg-[#F0F3E9] px-3.5 py-2.5 text-sm text-[#244B3D]"><i data-lucide="badge-check" class="mt-0.5 h-4 w-4 shrink-0"></i><span>Covers Hobwell’s <a href="/tools/quote-analyser" class="underline decoration-[#929E73] underline-offset-4">clear quote checklist</a>: it says what’s included and how VAT and payment work. It checks the wording, not the work.</span></p>
          <script src="/hobwell/quote-rules.js?v=f27d259c"></script>
          <script src="/hobwell/clear-quote.js?v=2bd8790a"></script>
          <script id="clear-quote-text" type="application/json">${safeJson([quote.title, quote.details ?? '', quote.includesVat ? 'Price including VAT.' : 'Price plus VAT.', 'Quote valid until a set date.'].join('\n'))}</script>
          <script>
            (() => {
              const text = JSON.parse(document.getElementById('clear-quote-text').textContent);
              if (window.hobwellClearQuote && (${JSON.stringify(Boolean(quote.details && quote.details.trim().length >= 15))}) && window.hobwellClearQuote(text).clear) document.getElementById('clear-quote').hidden = false;
            })();
          </script>
          <div id="quote-actions" class="flex flex-col gap-3 border-t border-[#DDE2D5] pt-6">${actions(quote, mode, origin)}
            <p id="quote-status" role="status" class="text-sm text-[#465245]"></p>
          </div>
        </article>
        ${sample ? sampleChecks() : checks(quote)}
      </div>
      <script id="quote-data" type="application/json">${safeJson({ id: quote.id, token: mode.kind === 'accept' || mode.kind === 'outcome' ? mode.token : null })}</script>
      <script>
        (() => {
          const data = JSON.parse(document.getElementById('quote-data').textContent);
          const status = document.getElementById('quote-status');
          const send = async payload => {
            const res = await fetch('/api/quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: data.id, ...payload }) });
            if (res.status === 429) throw new Error('Too many tries just now. Please wait a few minutes.');
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(body.error === 'bot-detected' ? 'We couldn’t confirm you’re a person. Please refresh the page and try again.' : body.error === 'own-email' ? 'That’s the business’s own email. Please use yours.' : body.error === 'not-open' ? 'This quote can’t be accepted any more.' : body.error === 'pending-other' ? 'Someone has already started accepting this quote with a different email. If that wasn’t you, ask the business to send you a new quote link.' : body.error === 'bad-link' ? 'This link has expired or was already used.' : 'That didn’t work. Please try again.');
            return body;
          };
          const form = document.getElementById('accept-form');
          form?.addEventListener('submit', async event => {
            event.preventDefault();
            const email = document.getElementById('accept-email').value.trim();
            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter a valid email address.'; return; }
            const submit = form.querySelector('button[type=submit]');
            submit.disabled = true;
            status.textContent = 'Sending…';
            try {
              await send({ step: 'accept', email });
              status.textContent = 'Nearly done: check your inbox and click the link to confirm.';
            } catch (error) { status.textContent = error.message; } finally { submit.disabled = false; }
          });
          document.querySelectorAll('[data-copy-share]').forEach(button => button.addEventListener('click', async () => {
            await navigator.clipboard?.writeText(button.dataset.copyShare).catch(() => {});
            button.lastChild.textContent = 'Copied';
            setTimeout(() => { button.lastChild.textContent = 'Copy'; }, 1500);
          }));
          document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', async () => {
            document.querySelectorAll('[data-step]').forEach(b => { b.disabled = true; });
            status.textContent = 'Saving…';
            try {
              const result = await send({ step: button.dataset.step, token: data.token, result: button.dataset.result });
              status.textContent = button.dataset.step === 'confirm' ? 'Accepted. The business has been told and will be in touch.' : result.result === 'confirmed' ? 'Thanks. That goes on their record.' : 'Thanks. We’ve recorded that there was a problem.';
            } catch (error) {
              status.textContent = error.message;
              document.querySelectorAll('[data-step]').forEach(b => { b.disabled = false; });
            }
          }));
        })();
      </script>`

  return body
}
