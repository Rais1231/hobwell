import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { MIN_PEOPLE, type RealPrices } from '@/lib/price-index'
import { type QuoteCheck, type QuoteJob, resultQuery } from '@/lib/quote-check'
import { QUOTE_INBOX, quoteInboxReady } from '@/lib/quote-inbox'
import { checkJourney, nextStep } from '@/lib/pages/journey'
import { QUOTE_WHATSAPP } from '@/lib/whatsapp-quote-check'

// /quote-check: "Is this quote fair?" as its own page, with a result anyone can share. Built on the server, so the
// form works without JavaScript and every result has a link and a share card. Never names the contractor.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
// "Boiler service" → "boiler service" in a sentence, but "EV charger…" keeps its capitals.
const lowerFirst = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))
const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
// The page works like an instrument: 1 your quote, 2 the verdict, 3 your next step.
const stepLabel = (n: number, text: string, extra = '') => `<p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245] ${extra}"><span class="flex h-5 w-5 items-center justify-center rounded-full bg-[#244B3D] text-[10px] text-[#FFFFFF]">${n}</span>${text}</p>`
const STATUS: Record<QuoteCheck['tone'], [string, string]> = { good: ['circle-check', 'Fair price'], fair: ['triangle-alert', 'A little high'], high: ['octagon-alert', 'High: ask why'], low: ['triangle-alert', 'Unusually low'] }
const field = 'mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const TONE: Record<QuoteCheck['tone'], string> = {
  fair: 'bg-[#244B3D] text-[#EEF1DF]',
  good: 'bg-[#244B3D] text-[#EEF1DF]',
  high: 'bg-[#7A2E22] text-[#FFFFFF]',
  low: 'bg-[#FAF0DF] text-[#5C4A2E]',
}

function form(jobs: QuoteJob[], c: QuoteCheck | null) {
  const options = jobs.map(j => `<option value="${escapeHtml(j.slug)}"${c?.job.slug === j.slug ? ' selected' : ''}>${escapeHtml(j.name)}</option>`).join('')
  return `
        <form action="/quote-check#result" method="get" aria-label="Your quote" class="grid gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 shadow-[0_18px_40px_-24px_rgba(35,62,50,0.35)] sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end sm:p-6">
          ${stepLabel(1, 'Your quote', 'sm:col-span-3')}
          <div><label for="qc-job" class="text-sm text-[#465245]">The job</label><select id="qc-job" name="job" class="${field}">${options}</select></div>
          <div><label for="qc-price" class="text-sm text-[#465245]">They quoted (£)</label><input id="qc-price" name="price" type="number" inputmode="decimal" min="1" max="100000" step="1" required value="${c ? c.price : ''}" class="${field} tabular-nums"></div>
          <button type="submit" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Check it</button>
          <p class="text-sm text-[#465245] sm:col-span-3">Want to see what a result looks like first? <a href="/quote-check?job=boiler-service&price=200&example=1#result" class="${link}">Try an overpriced example</a></p>
          <div class="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-3">
            <label class="flex items-center gap-2 text-sm text-[#465245]"><input type="checkbox" name="london" value="1"${c?.london ? ' checked' : ''} class="h-4 w-4 accent-[#244B3D]">I’m in or near London</label>
            <label class="flex items-center gap-2 text-sm text-[#465245]"><input type="checkbox" name="urgent" value="1"${c?.urgent ? ' checked' : ''} class="h-4 w-4 accent-[#244B3D]">Emergency, evening or weekend visit</label>
          </div>
          <div class="grid gap-4 border-t border-[#DDE2D5] pt-4 sm:col-span-3 sm:grid-cols-2">
            <div><label for="qc-area" class="text-sm text-[#465245]">Your postcode district (optional)</label><input id="qc-area" name="area" type="text" maxlength="5" placeholder="HP13" autocomplete="off" value="${escapeHtml(c?.area ?? '')}" aria-describedby="qc-area-help" class="${field} uppercase"><p id="qc-area-help" class="mt-1.5 text-xs text-[#465245]">The first part only, like HP13. Shown on your card.</p></div>
            <div><label for="qc-company" class="text-sm text-[#465245]">Their company number (optional)</label><input id="qc-company" name="company" type="text" maxlength="10" placeholder="12345678" autocomplete="off" aria-describedby="qc-company-help" class="${field} uppercase"><p id="qc-company-help" class="mt-1.5 text-xs text-[#465245]">From the quote or invoice. We check its status on Companies House; your card shows the facts, never the name or number.</p></div>
          </div>
        </form>`
}

/** Other ways in: forward the quote on WhatsApp or by email. Below the result once there is one. */
function forwardNotes(inboxReady: boolean) {
  return `${inboxReady ? inboxNote() : ''}
        <p class="rounded-2xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#263E34]">Got the quote on WhatsApp? Forward it, a photo of it or the PDF to Hobwell on WhatsApp at <a href="${QUOTE_WHATSAPP.link}" target="_blank" rel="noopener noreferrer" class="${link}">${QUOTE_WHATSAPP.display}</a>, or just send the company’s name. We’ll reply in a minute with the company check and how the price compares. We don’t keep the quote.</p>`
}

// Shown only once the quote inbox can receive mail (quoteInboxReady), so the address never bounces.
function inboxNote() {
  const inbox = QUOTE_INBOX()
  return `
        <p class="rounded-2xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#263E34]">Got the quote by email? Forward it, with any PDF, to <a href="mailto:${escapeHtml(inbox)}" class="${link}">${escapeHtml(inbox)}</a>. We’ll reply in a minute or two with the company check and how the price compares. We don’t keep the quote.</p>
        <p class="text-sm leading-relaxed text-[#465245]">To check the email is really from them, forward it <span class="text-[#263E34]">as an attachment</span> (Gmail: the three dots, then Forward as attachment. Outlook: More, then Forward as attachment). That keeps the business’s own email signature, so we can confirm it came from their mail server and wasn’t changed, then check any bank details in it.</p>`
}

function result(c: QuoteCheck, origin: string, real: RealPrices | null, example = false) {
  const url = `${origin}/quote-check?${resultQuery(c)}`
  const imageUrl = `${origin}/quote-check/og?${resultQuery(c)}`
  const shareText = `Quote check${c.area ? ` (${c.area})` : ''}: ${money(c.price)} for "${c.job.name}" vs a typical UK range of ${money(c.low)}–${money(c.high)}${c.gap ? ` (${c.gap})` : ''}.${c.company ? ` Company: ${c.company.label}.` : ''} Am I right to push back? Check yours free:`
  const conditions = [c.area, c.london ? 'London prices' : null, c.urgent ? 'emergency or out-of-hours visit' : null].filter(Boolean).join(' · ')
  // The homeowner, not Hobwell, asks whoever quoted to get checked: one message from their own phone or email, with
  // a link to the free trade sign-up (business.html greets them). Not shown once Hobwell has checked the company.
  const askLink = 'https://hobwell.co.uk/business?quoted=1&utm_source=homeowner&utm_medium=message&utm_campaign=quote_check_ask'
  const askMessage = `Hi, thanks for the quote. I’m ready to go ahead: once you’ve confirmed your insurance and company details on Hobwell (free, a few minutes), I’ll send the deposit over: ${askLink}`
  const askButton = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-[#244B3D] bg-[#FFFFFF] px-5 text-sm text-[#244B3D] transition hover:bg-[#FAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73]'
  const askBox = c.company?.checked
    ? ''
    : `<div class="flex flex-col gap-3 rounded-2xl border border-[#929E73] bg-[#F0F3E9] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">Ask whoever quoted to get checked</h3>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#263E34]">Before you go ahead, send them one message. Once they add their ID and insurance and Hobwell checks them, you can see it on their company page.</p>
            <div class="flex flex-wrap gap-2">
              <a href="https://wa.me/?text=${encodeURIComponent(askMessage)}" target="_blank" rel="noopener noreferrer" data-ask="whatsapp" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${icon('message-circle', 16)}WhatsApp</a>
              <a href="sms:?&body=${encodeURIComponent(askMessage)}" data-ask="text" class="${askButton}">${icon('smartphone', 16)}Text</a>
              <a href="mailto:?subject=${encodeURIComponent('About your quote')}&body=${encodeURIComponent(askMessage)}" data-ask="email" class="${askButton}">${icon('mail', 16)}Email</a>
              <button type="button" id="qc-ask-copy" data-message="${escapeHtml(askMessage)}" class="${askButton}">${icon('copy', 16)}<span>Copy message</span></button>
            </div>
            <details class="text-sm text-[#465245]">
              <summary class="cursor-pointer text-[#244B3D]">See the message</summary>
              <p class="mt-2 max-w-2xl rounded-xl bg-[#FFFFFF] p-3 leading-relaxed text-[#263E34]">${escapeHtml(askMessage)}</p>
            </details>
            <p class="text-sm leading-relaxed text-[#465245]">It’s sent from your own phone or email. Hobwell doesn’t contact them, and it’s free for them.</p>
          </div>`
  // Above the typical range: one polite question the homeowner can send, asking what's included or whether there's room.
  const priceMessage = `Hi, thanks for your quote of ${money(c.price)}. Similar jobs usually come in at ${money(c.low)}–${money(c.high)} in the UK. Could you tell me what’s included that takes it above that, or whether there’s any room on the price?`
  const priceBox = c.price > c.high
    ? `<div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">Ask about the price</h3>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#263E34]">${c.gap ? `It’s ${escapeHtml(lowerFirst(c.gap))}. ` : ''}A polite question often gets you a breakdown, or a better price. There may be a good reason it costs more, so ask before you decide.</p>
            <div class="flex flex-wrap gap-2">
              <a href="https://wa.me/?text=${encodeURIComponent(priceMessage)}" target="_blank" rel="noopener noreferrer" data-price-ask="whatsapp" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">${icon('message-circle', 16)}WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>
              <a href="sms:?&body=${encodeURIComponent(priceMessage)}" data-price-ask="text" class="${askButton}">${icon('smartphone', 16)}Text</a>
              <a href="mailto:?subject=${encodeURIComponent('About your quote')}&body=${encodeURIComponent(priceMessage)}" data-price-ask="email" class="${askButton}">${icon('mail', 16)}Email</a>
              <button type="button" id="qc-price-copy" data-message="${escapeHtml(priceMessage)}" class="${askButton}">${icon('copy', 16)}<span>Copy message</span></button>
            </div>
            <details class="text-sm text-[#465245]">
              <summary class="cursor-pointer text-[#244B3D]">See the message</summary>
              <p class="mt-2 max-w-2xl rounded-xl bg-[#FAF9F6] p-3 leading-relaxed text-[#263E34]">${escapeHtml(priceMessage)}</p>
            </details>
          </div>`
    : ''
  const nextBox = askBox || `<div class="flex flex-col gap-3 rounded-2xl border border-[#929E73] bg-[#F0F3E9] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">This business is checked on Hobwell</h3>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#263E34]">Before you pay, ask them for their Hobwell record link: it shows their ID and insurance checks, and lets you check the bank details on the quote are really theirs. Keep the deposit small.</p>
            <a href="/check" class="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">${icon('shield-check', 16)}Look up the company</a>
          </div>`
  return `
        <section id="result" aria-labelledby="qc-result" class="flex scroll-mt-6 flex-col gap-6">
          ${example
            ? `<p class="rounded-2xl border border-[#E6DCCB] bg-[#F4EDE0] p-4 text-[15px] leading-relaxed text-[#263E34]"><span class="font-semibold">A made-up example.</span> This shows what a high quote looks like. Enter your own job and price above to check yours.</p>`
            : `<script>(window.hbJourney = window.hbJourney || []).push(2${c.company?.checked ? ', 4' : ''})</script>`}
          ${stepLabel(2, 'The verdict', '-mb-3')}
          <div class="rounded-2xl p-6 sm:p-8 ${TONE[c.tone]}">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="text-xs uppercase tracking-widest opacity-80">${escapeHtml(c.job.name)}${conditions ? ` · ${escapeHtml(conditions)}` : ''}</p>
              <span class="inline-flex items-center gap-1.5 rounded-full border border-current px-3 py-1 text-sm">${icon(STATUS[c.tone][0], 16)}${STATUS[c.tone][1]}</span>
            </div>
            <h2 id="qc-result" class="mt-3 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(c.headline)}</h2>
            <p class="mt-3 text-lg tabular-nums">Typical UK range ${money(c.low)}–${money(c.high)}${c.gap ? ` · ${escapeHtml(c.gap)}` : ''}</p>
            <p class="mt-2 text-sm"><a href="/cost/${encodeURIComponent(c.job.slug)}" class="underline underline-offset-4">What’s included, what pushes the price up and the paperwork to expect</a></p>
            ${real && !c.london && !c.urgent ? `<p class="mt-2 text-[15px] tabular-nums opacity-90">Real quotes added on Hobwell: most between ${money(real.middleLow)} and ${money(real.middleHigh)}, from ${real.people} homeowners this year.</p>` : ''}
            ${c.company ? `<p class="mt-3 flex items-start gap-2 text-[15px]">${icon(c.company.active ? 'building-2' : 'triangle-alert', 16, 'mt-1')}<span>Company: ${escapeHtml(c.company.label)}</span></p>` : ''}
            <p class="mt-3 max-w-2xl text-[15px] leading-relaxed opacity-90">${escapeHtml(c.detail)}</p>
            ${c.job.source ? `<p class="mt-4 text-sm opacity-80">Range from <a href="${escapeHtml(c.job.source)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">MyJobQuote’s 2026 UK cost guide<span class="sr-only"> (opens in a new tab)</span></a>, supply and fit including labour.</p>` : ''}
          </div>
          ${stepLabel(3, 'Your next step', '-mb-3')}
          ${priceBox}
          ${nextBox}
          <script id="qc-data" type="application/json">${safeJson({ url, text: shareText, image: imageUrl, job: c.job.slug, price: c.price, area: c.area, london: c.london, urgent: c.urgent })}</script>
          ${example ? '' : `          <div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">Share this check</h3>
            <p class="text-sm text-[#465245]">Your card shows the job, price, range${c.area ? ', your district' : ''}${c.company ? ' and the company’s status' : ''}. It never names the business that quoted, and nothing is saved unless you choose to add your price below.</p>
            <img src="${escapeHtml(imageUrl)}" alt="Your shareable verdict card: ${escapeHtml(c.headline)}, typical UK range ${money(c.low)} to ${money(c.high)}." width="1200" height="630" loading="lazy" class="h-auto w-full max-w-xl rounded-xl border border-[#DDE2D5]">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="qc-share-image" class="inline-flex items-center gap-2 rounded-full bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60">${icon('image', 16)}Share anonymous verdict</button>
              <p id="qc-share-status" role="status" class="text-sm text-[#465245]"></p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input type="text" readonly value="${escapeHtml(url)}" aria-label="Link to this quote check" class="min-w-0 flex-1 basis-full rounded-xl sm:basis-0 border border-[#DDE2D5] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#929E73]">
              <button type="button" id="qc-copy" class="inline-flex items-center gap-2 rounded-full border border-[#DDE2D5] px-4 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${icon('copy', 16)}Copy link</button>
              <a href="https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">${icon('message-circle', 16)}WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>
              <button type="button" id="qc-share" hidden class="inline-flex items-center gap-2 rounded-full border border-[#DDE2D5] px-4 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${icon('share-2', 16)}More</button>
            </div>
          </div>
          <div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">Help other homeowners</h3>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#465245]">Is this a real quote you were given? Add it to the Hobwell Price Index. We save only the job${c.area ? ', the price and your district' : ' and the price'}, never your name or the business. Once ${MIN_PEOPLE} people have added prices for a job, everyone sees what it really costs. <a href="/privacy#price-index" class="${link}">How we use it</a></p>
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" id="qc-index-add" class="inline-flex items-center gap-2 rounded-full border border-[#244B3D] px-4 py-2.5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] disabled:opacity-60">${icon('plus', 16)}Add my price anonymously</button>
              <p id="qc-index-status" role="status" aria-live="polite" class="text-sm text-[#465245]"></p>
            </div>
          </div>`}
          ${c.price >= 2500 ? `<div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">What would make you more confident about this job?</h3>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#465245]">We’re looking at two kinds of protection, both through regulated partners. <span class="text-[#263E34]">We don’t offer either yet.</span> Which would you use for a job like this?</p>
            <ul class="flex max-w-2xl flex-col gap-1 text-sm leading-relaxed text-[#465245]">
              <li><span class="text-[#263E34]">Deposit protection:</span> your deposit is held safely until each stage of the work is done.</li>
              <li><span class="text-[#263E34]">An insurance-backed guarantee:</span> if the business stops trading, an insurer honours its guarantee on the work.</li>
            </ul>
            <div id="qc-deposit" class="flex flex-wrap items-center gap-2">
              <button type="button" data-deposit="protection" class="inline-flex min-h-11 items-center rounded-full border border-[#244B3D] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">Deposit protection</button>
              <button type="button" data-deposit="guarantee" class="inline-flex min-h-11 items-center rounded-full border border-[#244B3D] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">Insurance-backed guarantee</button>
              <button type="button" data-deposit="neither" class="inline-flex min-h-11 items-center rounded-full border border-[#DDE2D5] px-5 text-sm text-[#263E34] transition hover:border-[#929E73]">Neither</button>
            </div>
            <p id="qc-deposit-status" role="status" aria-live="polite" class="text-sm text-[#465245]"></p>
          </div>` : ''}
          ${nextStep({
            step: 3,
            title: 'Check the company before you pay',
            text: 'Look it up on the official register: how long it’s traded, whether its accounts are up to date, and any warning signs.',
            body: `<form action="/check" method="get" role="search" class="flex max-w-xl flex-wrap gap-2">
              <label for="qc-next-q" class="sr-only">Company name or number</label>
              <input id="qc-next-q" name="q" type="search" required maxlength="160" autocomplete="off" placeholder="Company name or number" class="min-h-11 min-w-0 flex-1 rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-4 text-sm text-[#263E34] outline-none placeholder:text-[#6A7566] focus:ring-2 focus:ring-[#C9D2B8]">
              <button type="submit" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#FFFFFF] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9D2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#244B3D]">Check it${icon('arrow-right', 16)}</button>
            </form>`,
          })}
          <div class="grid gap-6 lg:grid-cols-2">
            <div class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
              <h3 class="text-lg font-normal tracking-tight">Questions worth asking</h3>
              <ul class="mt-3 flex flex-col gap-2 text-[15px] leading-relaxed">${c.questions.map(q => `<li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span>${escapeHtml(q)}</span></li>`).join('')}</ul>
            </div>
            <div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6">
              <h3 class="text-lg font-normal tracking-tight">Want something to compare it with?</h3>
              <p class="text-[15px] leading-relaxed text-[#263E34]">Get up to three blind quotes from local professionals whose ID and insurance Hobwell has checked. Free.</p>
              <a href="/brief" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Get 3 blind quotes${icon('arrow-right', 16)}</a>
            </div>
          </div>
        </section>
        <script>
          (() => {
            const data = JSON.parse(document.getElementById('qc-data').textContent);
            // Opt-in only: nothing is sent unless the visitor presses the button (lib/price-index.ts).
            const indexAdd = document.getElementById('qc-index-add');
            const indexStatus = document.getElementById('qc-index-status');
            indexAdd?.addEventListener('click', async () => {
              indexAdd.disabled = true;
              indexStatus.textContent = 'Adding…';
              try {
                const res = await fetch('/api/price-index', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job: data.job, price: data.price, area: data.area, london: data.london, urgent: data.urgent }) });
                const out = await res.json().catch(() => ({}));
                if (res.ok) { indexStatus.textContent = 'Thank you. Your price is added, anonymously.'; indexAdd.hidden = true; return; }
                indexStatus.textContent = out.error === 'unusual' ? 'That price is far from the usual range, so we haven’t added it. If it’s right, it’s worth a second quote.' : out.error === 'rate-limited' ? 'You’ve added a few today. Thank you.' : 'That didn’t work. Please try again.';
              } catch {
                indexStatus.textContent = 'That didn’t work. Please try again.';
              }
              indexAdd.disabled = false;
            });
            // Vercel Web Analytics: a result page was viewed. Never the price or job details.
            window.va?.('event', { name: 'Quote check run', data: { where: 'quote-check' } });
            document.querySelectorAll('[data-deposit]').forEach(b => b.addEventListener('click', async () => {
              document.querySelectorAll('[data-deposit]').forEach(x => (x.disabled = true));
              await fetch('/api/deposit-interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: b.dataset.deposit }) }).catch(() => {});
              document.getElementById('qc-deposit-status').textContent = 'Thank you. That helps us decide.';
            }));
            const askCopy = document.getElementById('qc-ask-copy');
            askCopy?.addEventListener('click', async () => {
              await navigator.clipboard?.writeText(askCopy.dataset.message).catch(() => {});
              askCopy.lastChild.textContent = 'Copied';
              setTimeout(() => { askCopy.lastChild.textContent = 'Copy message'; }, 1500);
              window.va?.('event', { name: 'Quote check ask sent', data: { how: 'copy' } });
            });
            const priceCopy = document.getElementById('qc-price-copy');
            priceCopy?.addEventListener('click', async () => {
              await navigator.clipboard?.writeText(priceCopy.dataset.message).catch(() => {});
              priceCopy.lastChild.textContent = 'Copied';
              setTimeout(() => { priceCopy.lastChild.textContent = 'Copy message'; }, 1500);
              window.va?.('event', { name: 'Quote check price ask', data: { how: 'copy' } });
            });
            document.querySelectorAll('[data-price-ask]').forEach(a => a.addEventListener('click', () => window.va?.('event', { name: 'Quote check price ask', data: { how: a.dataset.priceAsk } })));
            document.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', () => window.va?.('event', { name: 'Quote check ask sent', data: { how: a.dataset.ask } })));
            const copy = document.getElementById('qc-copy');
            copy?.addEventListener('click', async () => {
              await navigator.clipboard?.writeText(data.url).catch(() => {});
              copy.lastChild.textContent = 'Copied';
              setTimeout(() => { copy.lastChild.textContent = 'Copy link'; }, 1500);
            });
            const share = document.getElementById('qc-share');
            if (navigator.share && share) {
              share.hidden = false;
              share.addEventListener('click', () => navigator.share({ title: 'Quote check', text: data.text, url: data.url }).catch(() => {}));
            }
            // The card itself: on phones it goes straight into WhatsApp, Facebook or Reddit as an image;
            // elsewhere it's saved as a picture and the link is copied, ready to paste with it.
            const shareImage = document.getElementById('qc-share-image');
            const status = document.getElementById('qc-share-status');
            shareImage?.addEventListener('click', async () => {
              shareImage.disabled = true;
              status.textContent = 'Making your card…';
              try {
                const blob = await (await fetch(data.image)).blob();
                const file = new File([blob], 'hobwell-quote-check.png', { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                  await navigator.share({ files: [file], title: 'Quote check', text: data.text + ' ' + data.url });
                  status.textContent = '';
                } else {
                  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'hobwell-quote-check.png' });
                  document.body.append(link);
                  link.click();
                  link.remove();
                  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                  await navigator.clipboard?.writeText(data.url).catch(() => {});
                  status.textContent = 'Card saved as a picture, and the link copied to paste with it.';
                }
              } catch (error) {
                status.textContent = error && error.name === 'AbortError' ? '' : 'That didn’t work. Use Copy link instead.';
              } finally {
                shareImage.disabled = false;
              }
            });
          })();
        </script>`
}

export async function quoteCheckPage(jobs: QuoteJob[], c: QuoteCheck | null, origin: string, opts: { companyNotFound?: boolean; realPrices?: RealPrices | null; example?: boolean } = {}) {
  const [template, inboxReady] = await Promise.all([loadTemplate('town'), quoteInboxReady()])
  const body = `
      <div class="flex flex-col gap-8 py-10">
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Free quote check</p>
          <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">Is this quote fair? Check it before you pay.</h1>
          <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#465245]">Your price against typical UK prices for the job, from published trade price guides, and the questions to ask before any deposit. Prices in your area can differ.</p>
        </div>
        ${checkJourney(2)}
        ${form(jobs, c)}
        ${c ? '' : forwardNotes(inboxReady)}
        <script>
          // Arrived from the quote analyser: it passes the price and company number after the #, so they never reach
          // a server. Fill the form with them and leave the job for the visitor to pick. A page the site got ready in
          // the background (prerendered) runs this before the visitor arrives, so wait until it's actually shown.
          const fill = () => {
            const carry = new URLSearchParams(location.hash.slice(1));
            const price = Number(carry.get('price'));
            const company = (carry.get('company') || '').toUpperCase();
            if (!(price > 0 && price <= 100000) && !/^[A-Z0-9]{8}$/.test(company)) return;
            if (price > 0 && price <= 100000) document.getElementById('qc-price').value = String(Math.round(price));
            if (/^[A-Z0-9]{8}$/.test(company)) document.getElementById('qc-company').value = company;
            history.replaceState(null, '', location.pathname + location.search);
            document.getElementById('qc-job').focus();
          };
          if (document.prerendering) document.addEventListener('prerenderingchange', fill, { once: true });
          else fill();
        </script>
        ${opts.companyNotFound ? `<p role="status" class="-mt-4 text-sm text-[#7A2E22]">We couldn’t find that company number on Companies House, so your card leaves the company out. Check the number on the quote, or ask for it.</p>` : ''}
        ${c ? result(c, origin, opts.realPrices ?? null, opts.example) : ''}
        ${c ? forwardNotes(inboxReady) : ''}
        <p class="text-sm text-[#465245]">Got two or three quotes? <a href="/quote-compare" class="${link}">Compare them side by side</a>: price, what each leaves out, and how safe each company is. Or <a href="/tools#tool-quote" class="${link}">copy a polite message to send</a>.</p>
      </div>`

  const query = c ? `?${resultQuery(c)}` : ''
  return renderPage(
    template,
    {
      title: c ? `Quote check: ${money(c.price)} for ${lowerFirst(c.job.name)} — Hobwell` : 'Is this quote fair? Check it before you pay a deposit — Hobwell',
      description: c
        ? `${money(c.price)} vs a typical UK range of ${money(c.low)}–${money(c.high)} for ${lowerFirst(c.job.name)}. ${c.verdict.replace(': ask why', '')}. Check your own quote free.`
        : 'Check a price you’ve been quoted against typical UK prices for common home jobs, and get the questions worth asking. Free, nothing saved.',
      // Every result is a combination of job and price, so only the plain page is indexed and canonical.
      url: `${origin}/quote-check`,
      image: `${origin}/quote-check/og${query}`,
      noindex: Boolean(c),
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${origin}/tools` },
            { '@type': 'ListItem', position: 3, name: 'Is this quote fair?', item: `${origin}/quote-check` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Is this quote fair? Free UK quote check',
          description: 'Before you pay a deposit, check a price you’ve been quoted against typical UK prices for common home jobs, and get the questions worth asking.',
          url: `${origin}/quote-check`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Any',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
          publisher: { '@type': 'Organization', name: 'Hobwell', url: origin },
        },
      ],
    },
    body,
  )
}
