import 'server-only'
import QRCode from 'qrcode'
import type { OpenTrade } from '@/lib/open-standard'
import { escapeHtml, loadTemplate, renderPage, type PageMeta } from '@/lib/page-template'
import { workRecordsHtml } from '@/lib/pages/work-records'
import { workRecords } from '@/lib/signoffs'
import { standardFor } from '@/lib/standard'

// A tradesperson's public Hobwell record at /r/<id>, plus the badge and QR code that link to it.
// It shows only what the open feed already publishes for businesses that opted in: never a phone, email or address.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const formatDate = (iso: string | null) => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return d ? `${d} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`
}

export const recordUrl = (origin: string, id: string) => `${origin}/r/${id}`

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`

function trackSentence(trade: OpenTrade) {
  const { jobs, wentAhead, direct } = trade.trackRecord
  const matched = jobs
    ? `${jobs} ${jobs === 1 ? 'job' : 'jobs'} chosen through Hobwell in the last 12 months. ${wentAhead} of them went ahead, as reported by the customer.`
    : 'No Hobwell jobs with a reported outcome in the last 12 months yet.'
  // Counted separately: jobs arranged directly (a Hobwell quote link or sign-off record), signed off by the customer
  // from their own email. A customer counts for only a few jobs a year with the same business.
  const arranged = direct ? ` Plus ${direct} ${direct === 1 ? 'job' : 'jobs'} arranged directly and signed off by the customer from their own email.` : ''
  return matched + arranged
}

/** "Check bank details before you pay": the form and its live check (lib/bank-check.ts). Shared by /r and /pay. */
export function bankCheckSection(trade: Pick<OpenTrade, 'id'>) {
  return `
          <section aria-labelledby="bank-title" class="mt-8 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5">
            <h2 id="bank-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('landmark', 20, 'text-[#244B3D]')}Check bank details before you pay</h2>
            <p class="mt-2 max-w-xl text-sm leading-relaxed text-[#465245]">Fake invoices and hacked emails can change the account you’re asked to pay. Type in the details from the invoice to see if they match the account Hobwell has checked for this business. Nothing you type is kept. <a href="/guides/check-builder-bank-details-before-paying" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">How invoice fraud works</a>.</p>
            <form id="bank-form" class="mt-4 flex flex-wrap items-end gap-3" novalidate>
              <div><label for="bank-sort" class="block text-sm text-[#465245]">Sort code</label><input id="bank-sort" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="12-34-56" class="mt-1.5 w-32 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-[#929E73]"></div>
              <div><label for="bank-account" class="block text-sm text-[#465245]">Account number</label><input id="bank-account" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="12345678" class="mt-1.5 w-40 rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-[#929E73]"></div>
              <button type="submit" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60">Check</button>
            </form>
            <p id="bank-result" role="status" aria-live="polite" class="mt-3 max-w-xl text-[15px] leading-relaxed empty:hidden"></p>
            <script>
              (() => {
                const form = document.getElementById('bank-form'), out = document.getElementById('bank-result');
                const say = (text, tone) => { out.textContent = text; out.style.color = tone === 'good' ? '#244B3D' : tone === 'bad' ? '#7A2E22' : '#465245'; };
                form.addEventListener('submit', async event => {
                  event.preventDefault();
                  const sortCode = document.getElementById('bank-sort').value.replace(/[\\s-]/g, ''), account = document.getElementById('bank-account').value.replace(/\\s/g, '');
                  if (!/^\\d{6}$/.test(sortCode) || !/^\\d{8}$/.test(account)) return say('Enter the 6-digit sort code and the 8-digit account number from the invoice.');
                  const button = form.querySelector('button'); button.disabled = true;
                  try {
                    const res = await fetch('/api/bank-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ${JSON.stringify(trade.id)}, sortCode, account }) });
                    const data = await res.json().catch(() => ({}));
                    if (res.status === 429) return say('Lots of checks just now. Please try again in an hour.');
                    if (data.result === 'match') {
                      say('These match the bank account Hobwell has checked for this business.', 'good');
                      if (data.receipt) {
                        const link = document.createElement('a');
                        link.href = '/deposit-check#' + encodeURIComponent(data.receipt);
                        link.target = '_blank'; link.rel = 'noopener';
                        link.textContent = 'Keep your deposit check receipt';
                        link.className = 'mt-2 block text-[15px] underline decoration-[#929E73] underline-offset-4';
                        out.append(document.createElement('br'), link);
                      }
                      return;
                    }
                    if (data.result === 'no-match') return say('These don’t match the account Hobwell has checked for this business. Don’t pay yet: call them on a number you already trust (not one from the invoice or email) and confirm their details.', 'bad');
                    if (data.result === 'not-checked') return say('This business hasn’t added checked bank details to Hobwell yet. Before paying, call them on a number you already trust to confirm the account.');
                    say('That didn’t work. Please try again.');
                  } catch { say('That didn’t work. Please try again.'); } finally { button.disabled = false; }
                });
              })();
            </script>
          </section>`
}

function recordBody(trade: OpenTrade, recordsHtml = '') {
  const name = escapeHtml(trade.businessName)
  const tradeName = escapeHtml(trade.trade)
  const shortId = escapeHtml(trade.id.slice(3, 9).toUpperCase())
  const areas = trade.areas.map(area => `<li class="rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-1 text-sm tabular-nums text-[#263E34]">${escapeHtml(area)}</li>`).join('')
  const services = trade.services.map(service => `<li class="rounded-full bg-[#F0F3E9] px-3 py-1 text-sm text-[#263E34]">${escapeHtml(service)}</li>`).join('')
  const credentials = trade.credentials
    .map(c => {
      const checked = formatDate(c.checkedOn)
      const expires = formatDate(c.expiresOn)
      const detail = [c.scheme ? escapeHtml(c.scheme) : null, checked ? `Checked ${checked}` : null, expires ? `valid until ${expires}` : null].filter(Boolean).join(' · ')
      return `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3 py-3">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${escapeHtml(c.label)}</span>${detail ? `<span class="mt-0.5 block text-sm text-[#465245]">${detail}</span>` : ''}</span></li>`
    })
    .join('')
  const slipRows = trade.credentials
    .slice(0, 4)
    .map(c => `<li class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2"><span>${escapeHtml(c.label)}</span><span class="tabular-nums text-[#465245]">${escapeHtml(formatDate(c.checkedOn) ?? 'Checked')}</span></li>`)
    .join('')
  const status = trade.available
    ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#F0F3E9] px-2.5 py-1 text-xs text-[#244B3D]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#929E73]"></span>Taking new work</span>`
    : `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#F2ECDE] px-2.5 py-1 text-xs text-[#7A5A2B]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#9A7A45]"></span>Paused new work for now</span>`
  const company = trade.companyNumber
    ? `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#465245]">${icon('building-2', 16, 'text-[#929E73]')}Limited company ${escapeHtml(trade.companyNumber)} · <a href="/check/${encodeURIComponent(trade.companyNumber)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See its Companies House check</a></p>`
    : ''

  return `
      <nav aria-label="Breadcrumb" class="py-5 text-sm text-[#465245]">
        <ol class="flex flex-wrap items-center gap-2">
          <li><a href="/" class="transition hover:text-[#244B3D]">Home</a></li>
          <li aria-hidden="true">›</li>
          <li>Hobwell records</li>
          <li aria-hidden="true">›</li>
          <li aria-current="page" class="text-[#263E34]">${name}</li>
        </ol>
      </nav>

      <div class="grid gap-10 pb-6 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div class="min-w-0">
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Hobwell record</p>
          <h1 class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${name}</h1>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <span class="text-[15px] text-[#465245]">${tradeName}</span>
            ${status}
          </div>
          <p class="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[#465245]">
            This is ${name}’s public record on Hobwell: the checks we’ve made against the official source, and how their Hobwell jobs went.
            It’s a record, not a rating or a recommendation.
          </p>
          ${company}

          <section aria-labelledby="checked-title" class="mt-10 border-t border-[#DDE2D5] pt-6">
            <h2 id="checked-title" class="text-lg font-normal tracking-tight">What Hobwell has checked</h2>
            <ul class="mt-2 divide-y divide-[#DDE2D5]">${credentials}</ul>
            <p class="mt-3 text-sm leading-relaxed text-[#465245]">About to pay them? <a href="/verify/${encodeURIComponent(trade.id)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Run a live, signed check</a> of their company status and checks right now.</p>
          </section>

          ${bankCheckSection(trade)}

          <section aria-labelledby="standard-title" class="mt-8 rounded-2xl bg-[#F0F3E9] p-5">
            <h2 id="standard-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 20, 'text-[#244B3D]')}Meets the Hobwell standard</h2>
            <p class="mt-2 max-w-xl text-sm leading-relaxed text-[#465245]">The same rules every business on Hobwell keeps. If one stops being met, this record and its jobs stop until it’s put right.</p>
            <ul class="mt-3 flex flex-col gap-2.5">${standardFor(Boolean(trade.companyNumber))
              .map(s => `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${escapeHtml(s.title)}</span><span class="block text-sm leading-relaxed text-[#465245]">${escapeHtml(s.rule)}</span></span></li>`)
              .join('')}</ul>
            <a href="/rules#standard" class="mt-3 inline-block text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4">How each rule is enforced</a>
          </section>

          <section aria-labelledby="track-title" class="mt-8 border-t border-[#DDE2D5] pt-6">
            <h2 id="track-title" class="text-lg font-normal tracking-tight">Track record</h2>
            <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(trackSentence(trade))}</p>
            <p class="mt-2 text-sm text-[#465245]">On Hobwell since ${escapeHtml(formatDate(trade.listedSince) ?? trade.listedSince)}.</p>
          </section>
          ${recordsHtml}

          <section aria-labelledby="areas-title" class="mt-8 border-t border-[#DDE2D5] pt-6">
            <h2 id="areas-title" class="text-lg font-normal tracking-tight">Where they work</h2>
            <ul class="mt-3 flex flex-wrap gap-2" aria-label="Postcode districts covered">${areas}</ul>
            ${services ? `<h3 class="mt-6 text-sm text-[#465245]">Jobs they take</h3><ul class="mt-2 flex flex-wrap gap-2">${services}</ul>` : ''}
          </section>
        </div>

        <aside class="flex flex-col gap-6">
          <article aria-label="Record summary" class="hb-docket relative -rotate-[1deg] px-5 pb-4 pt-7">
            <div class="flex items-center justify-between gap-3 border-b-2 border-[#263E34] pb-2 text-xs uppercase tracking-[0.18em]">
              <span>Hobwell record</span>
              <span class="tabular-nums tracking-[0.12em]">No. ${shortId}</span>
            </div>
            <p class="pt-3 font-['Plus_Jakarta_Sans'] text-base font-medium tracking-tight">${name}</p>
            <p class="mt-0.5 text-xs text-[#465245]">${tradeName}</p>
            <ol class="hb-ruled mt-3 text-xs">${slipRows}</ol>
            <div aria-hidden="true" class="hb-stamp pointer-events-none absolute right-4 top-14 scale-[0.8] text-center">
              <span class="block text-xs font-semibold uppercase leading-none tracking-[0.2em]">Checked</span>
            </div>
          </article>

          <div class="rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5">
            <h2 class="text-base font-normal tracking-tight">Want a quote from ${name}?</h2>
            <p class="mt-2 text-sm leading-relaxed text-[#465245]">Describe the job in your own words. It goes to ${name} first, with your contact details kept private until you choose a quote. If they can’t quote within two days, Hobwell asks up to two other checked professionals nearby.</p>
            <a href="/brief?for=${encodeURIComponent(trade.id)}${trade.services[0] ? `&amp;service=${encodeURIComponent(trade.services[0])}` : ''}" class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Ask ${name} for a quote${icon('arrow-right', 16)}</a>
            <a href="/brief" class="mt-3 inline-block text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Or get up to three quotes from anyone nearby</a>
          </div>

          <p class="flex items-start gap-2 text-sm leading-relaxed text-[#465245]">${icon('info', 16, 'mt-0.5 text-[#929E73]')}<span>Hobwell matches every brief by fixed rules, so no business can pay to appear first. <a href="/open" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">How it works</a></span></p>
          <p class="text-sm text-[#465245]">Work in a trade? <a href="/business" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Get your own Hobwell record</a></p>
        </aside>
      </div>`
}

const missingBody = `
      <section class="mx-auto max-w-xl py-24 text-center">
        <p class="text-xs uppercase tracking-widest text-[#465245]">Hobwell record</p>
        <h1 class="mt-4 text-2xl font-normal tracking-tight">This record isn’t available</h1>
        <p class="mt-3 text-[15px] leading-relaxed text-[#465245]">The business may have chosen not to be listed, or its checks may need renewing. Records only show while a business has opted in and its ID and insurance are checked and current.</p>
        <a href="/" class="mt-6 inline-flex items-center gap-2 rounded-full border border-[#DDE2D5] px-5 py-2.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">Go to Hobwell</a>
      </section>`

export async function recordPage(trade: OpenTrade | null, origin: string, id: string) {
  const template = await loadTemplate('record')
  if (!trade) {
    return renderPage(template, { title: 'Record not available — Hobwell', description: 'This Hobwell record isn’t available.', url: recordUrl(origin, id), noindex: true }, missingBody)
  }
  const url = recordUrl(origin, trade.id)
  const checks = trade.credentials.map(c => c.label.toLowerCase()).join(', ')
  const meta: PageMeta = {
    title: `${trade.businessName}: ${trade.trade} — Hobwell record`,
    description: `${trade.businessName} is a ${trade.trade.toLowerCase()} business on Hobwell covering ${trade.areas.slice(0, 6).join(', ')}. Checked: ${checks}. ${trackSentence(trade)}`,
    url,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: trade.businessName,
        url,
        description: `${trade.trade} business on Hobwell.`,
        areaServed: trade.areas.map(area => ({ '@type': 'Place', name: `${area} postcode district` })),
        ...(trade.companyNumber ? { identifier: { '@type': 'PropertyValue', propertyID: 'Companies House', value: trade.companyNumber } } : {}),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: trade.businessName, item: url },
        ],
      },
    ],
  }
  // The customer-signed work records it has published, each linking to its signed receipt.
  const records = await workRecords({ recordId: trade.id, limit: 12 }).catch(() => [])
  return renderPage(template, meta, recordBody(trade, workRecordsHtml(records)))
}

/** A QR code that opens the record, for vans, invoices and business cards. */
export function qrSvg(url: string) {
  return QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B3B30', light: '#FFFFFF' } })
}
