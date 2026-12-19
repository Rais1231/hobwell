import 'server-only'
import QRCode from 'qrcode'
import type { OpenTrade } from '@/lib/open-standard'
import { escapeHtml, loadTemplate, renderPage, type PageMeta } from '@/lib/page-template'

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
  // Counted separately: arranged directly with a Hobwell quote link, confirmed by the customer from their own email.
  const arranged = direct ? ` Plus ${direct} ${direct === 1 ? 'job' : 'jobs'} arranged directly with a Hobwell quote, confirmed by the customer as done as quoted.` : ''
  return matched + arranged
}

function recordBody(trade: OpenTrade) {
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
      return `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3 py-3">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${escapeHtml(c.label)}</span>${detail ? `<span class="mt-0.5 block text-sm text-[#5E6A5B]">${detail}</span>` : ''}</span></li>`
    })
    .join('')
  const slipRows = trade.credentials
    .slice(0, 4)
    .map(c => `<li class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2"><span>${escapeHtml(c.label)}</span><span class="tabular-nums text-[#5E6A5B]">${escapeHtml(formatDate(c.checkedOn) ?? 'Checked')}</span></li>`)
    .join('')
  const status = trade.available
    ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#F0F3E9] px-2.5 py-1 text-xs text-[#244B3D]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#929E73]"></span>Taking new work</span>`
    : `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#F2ECDE] px-2.5 py-1 text-xs text-[#7A5A2B]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#9A7A45]"></span>Paused new work for now</span>`
  const company = trade.companyNumber
    ? `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#5E6A5B]">${icon('building-2', 16, 'text-[#929E73]')}Limited company ${escapeHtml(trade.companyNumber)} · <a href="/check/${encodeURIComponent(trade.companyNumber)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See its Companies House check</a></p>`
    : ''

  return `
      <nav aria-label="Breadcrumb" class="py-5 text-sm text-[#5E6A5B]">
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
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Hobwell record</p>
          <h1 class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${name}</h1>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <span class="text-[15px] text-[#5E6A5B]">${tradeName}</span>
            ${status}
          </div>
          <p class="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">
            This is ${name}’s public record on Hobwell: the checks we’ve made against the official source, and how their Hobwell jobs went.
            It’s a record, not a rating or a recommendation.
          </p>
          ${company}

          <section aria-labelledby="checked-title" class="mt-10 border-t border-[#DDE2D5] pt-6">
            <h2 id="checked-title" class="text-lg font-normal tracking-tight">What Hobwell has checked</h2>
            <ul class="mt-2 divide-y divide-[#DDE2D5]">${credentials}</ul>
          </section>

          <section aria-labelledby="track-title" class="mt-8 border-t border-[#DDE2D5] pt-6">
            <h2 id="track-title" class="text-lg font-normal tracking-tight">Track record</h2>
            <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(trackSentence(trade))}</p>
            <p class="mt-2 text-sm text-[#5E6A5B]">On Hobwell since ${escapeHtml(formatDate(trade.listedSince) ?? trade.listedSince)}.</p>
          </section>

          <section aria-labelledby="areas-title" class="mt-8 border-t border-[#DDE2D5] pt-6">
            <h2 id="areas-title" class="text-lg font-normal tracking-tight">Where they work</h2>
            <ul class="mt-3 flex flex-wrap gap-2" aria-label="Postcode districts covered">${areas}</ul>
            ${services ? `<h3 class="mt-6 text-sm text-[#5E6A5B]">Jobs they take</h3><ul class="mt-2 flex flex-wrap gap-2">${services}</ul>` : ''}
          </section>
        </div>

        <aside class="flex flex-col gap-6">
          <article aria-label="Record summary" class="hb-docket relative -rotate-[1deg] px-5 pb-4 pt-7">
            <div class="flex items-center justify-between gap-3 border-b-2 border-[#263E34] pb-2 text-xs uppercase tracking-[0.18em]">
              <span>Hobwell record</span>
              <span class="tabular-nums tracking-[0.12em]">No. ${shortId}</span>
            </div>
            <p class="pt-3 font-['Manrope'] text-base font-medium tracking-tight">${name}</p>
            <p class="mt-0.5 text-xs text-[#5E6A5B]">${tradeName}</p>
            <ol class="hb-ruled mt-3 text-xs">${slipRows}</ol>
            <div aria-hidden="true" class="hb-stamp pointer-events-none absolute right-4 top-14 scale-[0.8] text-center">
              <span class="block text-xs font-semibold uppercase leading-none tracking-[0.2em]">Checked</span>
            </div>
          </article>

          <div class="rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5">
            <h2 class="text-base font-normal tracking-tight">Need a job doing?</h2>
            <p class="mt-2 text-sm leading-relaxed text-[#5E6A5B]">Describe it in your own words. Hobwell sends it to up to three checked professionals nearby, and you compare their quotes.</p>
            <a href="/brief" class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Start a brief${icon('arrow-right', 16)}</a>
          </div>

          <p class="flex items-start gap-2 text-sm leading-relaxed text-[#5E6A5B]">${icon('info', 16, 'mt-0.5 text-[#929E73]')}<span>Hobwell matches every brief by fixed rules, so no business can pay to appear first. <a href="/open" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">How it works</a></span></p>
          <p class="text-sm text-[#5E6A5B]">Work in a trade? <a href="/business" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Get your own Hobwell record</a></p>
        </aside>
      </div>`
}

const missingBody = `
      <section class="mx-auto max-w-xl py-24 text-center">
        <p class="text-xs uppercase tracking-widest text-[#5E6A5B]">Hobwell record</p>
        <h1 class="mt-4 text-2xl font-normal tracking-tight">This record isn’t available</h1>
        <p class="mt-3 text-[15px] leading-relaxed text-[#5E6A5B]">The business may have chosen not to be listed, or its checks may need renewing. Records only show while a business has opted in and its ID and insurance are checked and current.</p>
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
  return renderPage(template, meta, recordBody(trade))
}

const xml = (value: string) => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch] as string)
const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value)

/** The badge a business can put on its website, linking to its record. Plain SVG so it works anywhere an image does. */
export function badgeSvg(trade: OpenTrade) {
  const name = xml(clip(trade.businessName, 30))
  const line = xml(trade.trackRecord.wentAhead ? `ID & insurance checked · ${trade.trackRecord.wentAhead} jobs went ahead` : 'ID & insurance checked')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="88" viewBox="0 0 320 88" role="img" aria-label="${xml(`${trade.businessName}: checked on Hobwell`)}">
  <rect x="0.5" y="0.5" width="319" height="87" rx="14" fill="#FFFEFB" stroke="#DDE2D5"/>
  <rect x="14" y="20" width="48" height="48" rx="12" fill="#244B3D"/>
  <g transform="translate(26 32) scale(1)" fill="none" stroke="#EEF1DF" stroke-linecap="round" stroke-width="1.6"><path d="M7.71175 3.86711L6.32691 4.69205C4.02619 6.06258 2.87583 6.74785 2.33537 7.87519C1.79491 9.00253 1.98463 10.3211 2.36407 12.9581L2.64284 14.8955C3.13025 18.2829 3.37396 19.9766 4.54903 20.9884C5.72409 22.0002 7.44737 22.0002 10.8939 22.0002H13.1061C16.5526 22.0002 18.2759 22.0002 19.451 20.9884C20.626 19.9766 20.8697 18.2829 21.3572 14.8955L21.6359 12.9581C22.0154 10.3211 22.2051 9.00253 21.6646 7.87519C21.1242 6.74785 19.9738 6.06258 17.6731 4.69205L16.2882 3.86711C14.199 2.62253 13.1543 2.00024 12 2.00024C10.8457 2.00024 9.80104 2.62253 7.71175 3.86711Z"/><path d="M15 18H9"/></g>
  <text x="76" y="32" font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif" font-size="10" letter-spacing="1.4" fill="#5E6A5B">CHECKED ON HOBWELL</text>
  <text x="76" y="52" font-family="'Manrope', 'Helvetica Neue', Arial, sans-serif" font-size="16" font-weight="600" fill="#263E34">${name}</text>
  <text x="76" y="69" font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif" font-size="11" fill="#5E6A5B">${line}</text>
</svg>`
}

/** A QR code that opens the record, for vans, invoices and business cards. */
export function qrSvg(url: string) {
  return QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B3B30', light: '#FFFFFF' } })
}
