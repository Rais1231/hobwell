import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { type QuoteCheck, type QuoteJob, resultQuery } from '@/lib/quote-check'

// /quote-check: "Is this quote fair?" as its own page, with a result anyone can share. Built on the server, so the
// form works without JavaScript and every result has a link and a share card. Never names the contractor.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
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
        <form action="/quote-check" method="get" class="grid gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end sm:p-6">
          <div><label for="qc-job" class="text-sm text-[#5E6A5B]">The job</label><select id="qc-job" name="job" class="${field}">${options}</select></div>
          <div><label for="qc-price" class="text-sm text-[#5E6A5B]">They quoted (£)</label><input id="qc-price" name="price" type="number" inputmode="decimal" min="1" max="100000" step="1" required value="${c ? c.price : ''}" class="${field} tabular-nums"></div>
          <button type="submit" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Check it</button>
          <div class="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-3">
            <label class="flex items-center gap-2 text-sm text-[#5E6A5B]"><input type="checkbox" name="london" value="1"${c?.london ? ' checked' : ''} class="h-4 w-4 accent-[#244B3D]">I’m in or near London</label>
            <label class="flex items-center gap-2 text-sm text-[#5E6A5B]"><input type="checkbox" name="urgent" value="1"${c?.urgent ? ' checked' : ''} class="h-4 w-4 accent-[#244B3D]">Emergency, evening or weekend visit</label>
          </div>
        </form>`
}

function result(c: QuoteCheck, origin: string) {
  const url = `${origin}/quote-check?${resultQuery(c)}`
  const shareText = `Quote check: ${money(c.price)} for "${c.job.name}" vs a typical UK range of ${money(c.low)}–${money(c.high)}${c.gap ? ` (${c.gap})` : ''}. Check yours free:`
  const conditions = [c.london ? 'London prices' : null, c.urgent ? 'emergency or out-of-hours visit' : null].filter(Boolean).join(', ')
  return `
        <section aria-labelledby="qc-result" class="flex flex-col gap-6">
          <div class="rounded-2xl p-6 sm:p-8 ${TONE[c.tone]}">
            <p class="text-xs uppercase tracking-widest opacity-80">${escapeHtml(c.job.name)}${conditions ? ` · ${escapeHtml(conditions)}` : ''}</p>
            <h2 id="qc-result" class="mt-3 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(c.headline)}</h2>
            <p class="mt-3 text-lg tabular-nums">Typical UK range ${money(c.low)}–${money(c.high)}${c.gap ? ` · ${escapeHtml(c.gap)}` : ''}</p>
            <p class="mt-3 max-w-2xl text-[15px] leading-relaxed opacity-90">${escapeHtml(c.detail)}</p>
            ${c.job.source ? `<p class="mt-4 text-sm opacity-80">Range from <a href="${escapeHtml(c.job.source)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">MyJobQuote’s 2026 UK cost guide<span class="sr-only"> (opens in a new tab)</span></a>, supply and fit including labour.</p>` : ''}
          </div>
          <div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 class="text-lg font-normal tracking-tight">Share this check</h3>
            <p class="text-sm text-[#5E6A5B]">The link shows the job and price only. It never names the business that quoted, and nothing is saved.</p>
            <div class="flex flex-wrap items-center gap-2">
              <input type="text" readonly value="${escapeHtml(url)}" aria-label="Link to this quote check" class="min-w-0 flex-1 basis-full rounded-xl sm:basis-0 border border-[#DDE2D5] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#929E73]">
              <button type="button" id="qc-copy" class="inline-flex items-center gap-2 rounded-full border border-[#DDE2D5] px-4 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${icon('copy', 16)}Copy link</button>
              <a href="https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">${icon('message-circle', 16)}WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>
              <button type="button" id="qc-share" hidden class="inline-flex items-center gap-2 rounded-full border border-[#DDE2D5] px-4 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${icon('share-2', 16)}More</button>
            </div>
            <script id="qc-data" type="application/json">${safeJson({ url, text: shareText })}</script>
          </div>
          <div class="grid gap-6 lg:grid-cols-2">
            <div class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
              <h3 class="text-lg font-normal tracking-tight">Questions worth asking</h3>
              <ul class="mt-3 flex flex-col gap-2 text-[15px] leading-relaxed">${c.questions.map(q => `<li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span>${escapeHtml(q)}</span></li>`).join('')}</ul>
            </div>
            <div class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6">
              <h3 class="text-lg font-normal tracking-tight">Want something to compare it with?</h3>
              <p class="text-[15px] leading-relaxed text-[#263E34]">Get up to three blind quotes from local professionals whose ID and insurance Hobwell has checked. Free.</p>
              <a href="/brief" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Get 3 blind quotes${icon('arrow-right', 16)}</a>
              <p class="text-sm text-[#5E6A5B]">Quoted by a limited company? <a href="/check" class="${link}">Check it on Companies House</a>.</p>
            </div>
          </div>
        </section>
        <script>
          (() => {
            const data = JSON.parse(document.getElementById('qc-data').textContent);
            const copy = document.getElementById('qc-copy');
            copy.addEventListener('click', async () => {
              await navigator.clipboard?.writeText(data.url).catch(() => {});
              copy.lastChild.textContent = 'Copied';
              setTimeout(() => { copy.lastChild.textContent = 'Copy link'; }, 1500);
            });
            const share = document.getElementById('qc-share');
            if (navigator.share) {
              share.hidden = false;
              share.addEventListener('click', () => navigator.share({ title: 'Quote check', text: data.text, url: data.url }).catch(() => {}));
            }
          })();
        </script>`
}

export async function quoteCheckPage(jobs: QuoteJob[], c: QuoteCheck | null, origin: string) {
  const template = await loadTemplate('town')
  const body = `
      <div class="flex flex-col gap-8 py-10">
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Free quote check</p>
          <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">Is this quote fair?</h1>
          <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">Compare a price you’ve been quoted with typical UK prices from published trade price guides, from a dripping tap to a new boiler. Prices in your area can differ.</p>
        </div>
        ${form(jobs, c)}
        ${c ? result(c, origin) : ''}
        <p class="text-sm text-[#5E6A5B]">Want to compare two quotes or copy a polite message to send? <a href="/tools#tool-quote" class="${link}">Use the full quote tool</a>.</p>
      </div>`

  const query = c ? `?${resultQuery(c)}` : ''
  return renderPage(
    template,
    {
      title: c ? `Quote check: ${money(c.price)} for ${c.job.name.toLowerCase()} — Hobwell` : 'Is this quote fair? Free UK quote check — Hobwell',
      description: c
        ? `${money(c.price)} vs a typical UK range of ${money(c.low)}–${money(c.high)} for ${c.job.name.toLowerCase()}. ${c.verdict.replace(': ask why', '')}. Check your own quote free.`
        : 'Check a price you’ve been quoted against typical UK prices for common home jobs, and get the questions worth asking. Free, nothing saved.',
      // Every result is a combination of job and price, so only the plain page is indexed and canonical.
      url: `${origin}/quote-check`,
      image: `${origin}/quote-check/og${query}`,
      noindex: Boolean(c),
    },
    body,
  )
}
