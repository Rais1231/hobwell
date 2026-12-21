import 'server-only'
import QRCode from 'qrcode'
import type { OpenTrade } from '@/lib/open-standard'
import { escapeHtml, loadTemplate, renderPage, type PageMeta } from '@/lib/page-template'
import { workRecordsHtml } from '@/lib/pages/work-records'
import { workRecords } from '@/lib/signoffs'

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

function recordBody(trade: OpenTrade, recordsHtml = '') {
  const name = escapeHtml(trade.businessName)
  const tradeName = escapeHtml(trade.trade)
  const shortId = escapeHtml(trade.id.slice(3, 9).toUpperCase())
  const areas = trade.areas.map(area => `<li class="rounded-full border border-[#EADFC6] bg-[#FFFFFF] px-3 py-1 text-sm tabular-nums text-[#1E4A3E]">${escapeHtml(area)}</li>`).join('')
  const services = trade.services.map(service => `<li class="rounded-full bg-[#FBF1DE] px-3 py-1 text-sm text-[#1E4A3E]">${escapeHtml(service)}</li>`).join('')
  const credentials = trade.credentials
    .map(c => {
      const checked = formatDate(c.checkedOn)
      const expires = formatDate(c.expiresOn)
      const detail = [c.scheme ? escapeHtml(c.scheme) : null, checked ? `Checked ${checked}` : null, expires ? `valid until ${expires}` : null].filter(Boolean).join(' · ')
      return `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3 py-3">${icon('check', 16, 'mt-0.5 text-[#1E4A3E]')}<span><span class="block text-[15px] text-[#1E4A3E]">${escapeHtml(c.label)}</span>${detail ? `<span class="mt-0.5 block text-sm text-[#5C6B65]">${detail}</span>` : ''}</span></li>`
    })
    .join('')
  const slipRows = trade.credentials
    .slice(0, 4)
    .map(c => `<li class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2"><span>${escapeHtml(c.label)}</span><span class="tabular-nums text-[#5C6B65]">${escapeHtml(formatDate(c.checkedOn) ?? 'Checked')}</span></li>`)
    .join('')
  const status = trade.available
    ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#FBF1DE] px-2.5 py-1 text-xs text-[#1E4A3E]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#E9A23B]"></span>Taking new work</span>`
    : `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#F2ECDE] px-2.5 py-1 text-xs text-[#7A5A2B]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#9A7A45]"></span>Paused new work for now</span>`
  const company = trade.companyNumber
    ? `<p class="mt-4 flex items-center gap-2 text-[15px] text-[#5C6B65]">${icon('building-2', 16, 'text-[#2E6A56]')}Limited company ${escapeHtml(trade.companyNumber)} · <a href="/check/${encodeURIComponent(trade.companyNumber)}" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">See its Companies House check</a></p>`
    : ''

  return `
      <nav aria-label="Breadcrumb" class="py-5 text-sm text-[#5C6B65]">
        <ol class="flex flex-wrap items-center gap-2">
          <li><a href="/" class="transition hover:text-[#1E4A3E]">Home</a></li>
          <li aria-hidden="true">›</li>
          <li>Hobwell records</li>
          <li aria-hidden="true">›</li>
          <li aria-current="page" class="text-[#1E4A3E]">${name}</li>
        </ol>
      </nav>

      <div class="grid gap-10 pb-6 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div class="min-w-0">
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5C6B65]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>Hobwell record</p>
          <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-4xl">${name}</h1>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <span class="text-[15px] text-[#5C6B65]">${tradeName}</span>
            ${status}
          </div>
          <p class="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[#5C6B65]">
            This is ${name}’s public record on Hobwell: the checks we’ve made against the official source, and how their Hobwell jobs went.
            It’s a record, not a rating or a recommendation.
          </p>
          ${company}

          <section aria-labelledby="checked-title" class="mt-10 border-t border-[#EADFC6] pt-6">
            <h2 id="checked-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">What Hobwell has checked</h2>
            <ul class="mt-2 divide-y divide-[#EADFC6]">${credentials}</ul>
          </section>

          <section aria-labelledby="track-title" class="mt-8 border-t border-[#EADFC6] pt-6">
            <h2 id="track-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Track record</h2>
            <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-[#1E4A3E]">${escapeHtml(trackSentence(trade))}</p>
            <p class="mt-2 text-sm text-[#5C6B65]">On Hobwell since ${escapeHtml(formatDate(trade.listedSince) ?? trade.listedSince)}.</p>
          </section>
          ${recordsHtml}

          <section aria-labelledby="areas-title" class="mt-8 border-t border-[#EADFC6] pt-6">
            <h2 id="areas-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Where they work</h2>
            <ul class="mt-3 flex flex-wrap gap-2" aria-label="Postcode districts covered">${areas}</ul>
            ${services ? `<h3 class="mt-6 text-sm text-[#5C6B65]">Jobs they take</h3><ul class="mt-2 flex flex-wrap gap-2">${services}</ul>` : ''}
          </section>
        </div>

        <aside class="flex flex-col gap-6">
          <article aria-label="Record summary" class="hb-docket relative -rotate-[1deg] px-5 pb-4 pt-7">
            <div class="flex items-center justify-between gap-3 border-b-2 border-[#1E4A3E] pb-2 text-xs uppercase tracking-[0.18em]">
              <span>Hobwell record</span>
              <span class="tabular-nums tracking-[0.12em]">No. ${shortId}</span>
            </div>
            <p class="pt-3 font-['Manrope'] text-base font-medium tracking-tight">${name}</p>
            <p class="mt-0.5 text-xs text-[#5C6B65]">${tradeName}</p>
            <ol class="hb-ruled mt-3 text-xs">${slipRows}</ol>
            <div aria-hidden="true" class="hb-stamp pointer-events-none absolute right-4 top-14 scale-[0.8] text-center">
              <span class="block text-xs font-semibold uppercase leading-none tracking-[0.2em]">Checked</span>
            </div>
          </article>

          <div class="rounded-2xl border border-[#EADFC6] bg-[#FBF1DE] p-5">
            <h2 class="text-base font-normal tracking-tight">Want a quote from ${name}?</h2>
            <p class="mt-2 text-sm leading-relaxed text-[#5C6B65]">Describe the job in your own words. It goes to ${name} first, with your contact details kept private until you choose a quote. If they can’t quote within two days, Hobwell asks up to two other checked professionals nearby.</p>
            <a href="/brief?for=${encodeURIComponent(trade.id)}${trade.services[0] ? `&amp;service=${encodeURIComponent(trade.services[0])}` : ''}" class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#1E4A3E] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#16302A]">Ask ${name} for a quote${icon('arrow-right', 16)}</a>
            <a href="/brief" class="mt-3 inline-block text-sm text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">Or get up to three quotes from anyone nearby</a>
          </div>

          <p class="flex items-start gap-2 text-sm leading-relaxed text-[#5C6B65]">${icon('info', 16, 'mt-0.5 text-[#2E6A56]')}<span>Hobwell matches every brief by fixed rules, so no business can pay to appear first. <a href="/open" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">How it works</a></span></p>
          <p class="text-sm text-[#5C6B65]">Work in a trade? <a href="/business" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">Get your own Hobwell record</a></p>
        </aside>
      </div>`
}

const missingBody = `
      <section class="mx-auto max-w-xl py-24 text-center">
        <p class="text-xs uppercase tracking-widest text-[#5C6B65]">Hobwell record</p>
        <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 text-2xl font-bold tracking-[-0.01em]">This record isn’t available</h1>
        <p class="mt-3 text-[15px] leading-relaxed text-[#5C6B65]">The business may have chosen not to be listed, or its checks may need renewing. Records only show while a business has opted in and its ID and insurance are checked and current.</p>
        <a href="/" class="mt-6 inline-flex items-center gap-2 rounded-full border border-[#EADFC6] px-5 py-2.5 text-sm text-[#1E4A3E] transition hover:border-[#E9A23B] hover:bg-[#FBF1DE]">Go to Hobwell</a>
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
  return QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#16302A', light: '#FFFFFF' } })
}
