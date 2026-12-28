import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'

// /contractor-check-extension: the Hobwell Contractor Check Chrome extension (source in /extension-check), for
// letting agents, property managers, surveyors and claims handlers who vet contractors in the browser all day.
// Once it's published, put its Chrome Web Store address here and the page offers that instead of the download.
const CHROME_STORE_URL = ''
const DOWNLOAD = '/hobwell/downloads/hobwell-contractor-check-extension.zip'

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const button = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1B3B30] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2'

export async function contractorExtensionPage(origin: string) {
  const template = await loadTemplate('town')
  const path = '/contractor-check-extension'
  const steps: [string, string][] = [
    ['Open a contractor’s website or directory page', 'Their own site, a directory listing, or a quote page: anywhere you vet contractors.'],
    ['Click the Hobwell icon', 'A side panel finds the company number on the page (or the business’s name and postcode) and checks it.'],
    ['See their standing, and keep the record', 'Companies House standing, overdue filings, any Gazette winding-up petition, and Hobwell’s ID and insurance checks with expiry dates. Save the signed record or copy a summary for your compliance file.'],
  ]
  const install = CHROME_STORE_URL
    ? `<a href="${escapeHtml(CHROME_STORE_URL)}" rel="noopener" class="${button}">Add to Chrome${icon('arrow-right', 16)}</a>`
    : `<a href="${DOWNLOAD}" download class="${button}">${icon('download', 16)}Download the extension</a>
        <ol class="mt-5 flex max-w-2xl list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-[#4E5B4C]">
          <li>Unzip the download into a folder you’ll keep.</li>
          <li>In Chrome or Edge, open <code class="rounded bg-[#F0F3E9] px-1.5 py-0.5 text-sm text-[#263E34]">chrome://extensions</code> and switch on <strong class="font-medium text-[#263E34]">Developer mode</strong>.</li>
          <li>Click <strong class="font-medium text-[#263E34]">Load unpacked</strong> and choose the folder. Pin the Hobwell icon to your toolbar.</li>
        </ol>
        <p class="mt-3 max-w-2xl text-sm text-[#4E5B4C]">It’ll be in the Chrome Web Store soon, which makes this one click, and lets your IT team install it for everyone.</p>`

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'For trades & professionals', href: '/business' }, { name: 'Contractor Check extension' }])}
      <section class="pb-12 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#4E5B4C]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>For letting agents, property managers and surveyors</p>
        <h1 class="mt-4 max-w-2xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-5xl">Check any contractor without leaving the page you’re on.</h1>
        <p class="mt-5 max-w-xl text-pretty text-[17px] leading-relaxed text-[#4E5B4C]">One click on a contractor’s website or listing shows their Companies House standing, any court petition to close them, and whether Hobwell has checked their ID and insurance. Free, with a signed record for your file.</p>
        <div class="mt-7">${install}</div>
      </section>

      <section aria-labelledby="how-title" class="border-t border-[#DDE2D5] py-12">
        <h2 id="how-title" class="text-2xl font-normal tracking-tight">How it works</h2>
        <ol class="mt-5 flex max-w-3xl flex-col">
          ${steps.map(([t, d], i) => `<li class="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3 border-t border-[#DDE2D5] py-4"><span class="text-sm tabular-nums text-[#929E73]">${i + 1}</span><div><p class="text-[15px] text-[#263E34]">${escapeHtml(t)}</p><p class="mt-1 text-sm leading-relaxed text-[#4E5B4C]">${escapeHtml(d)}</p></div></li>`).join('')}
        </ol>
      </section>

      <section aria-labelledby="privacy-title" class="mb-12 grid gap-8 border-t border-[#DDE2D5] py-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="privacy-title" class="text-2xl font-normal tracking-tight">What it can and can’t see</h2>
          <p class="mt-3 text-[15px] leading-relaxed text-[#4E5B4C]">Only the page you’re on, and only when you click the Hobwell icon. It reads company numbers and the business details the page publishes for search engines, sends just those to Hobwell, and keeps nothing. It can’t see your other tabs, your email or your accounts. If you switch on “Check pages automatically”, Chrome asks your permission first, and you can switch it off at any time.</p>
        </div>
        <div>
          <h2 class="text-2xl font-normal tracking-tight">For your compliance file</h2>
          <p class="mt-3 text-[15px] leading-relaxed text-[#4E5B4C]">“Save signed record” downloads a verification signed by Hobwell, with the date and what the register showed, that anyone can check against Hobwell’s public keys later. “Copy summary” gives you a line for your notes or job file.</p>
        </div>
      </section>`

  return renderPage(
    template,
    {
      title: 'Hobwell Contractor Check for Chrome: vet contractors from any page — Hobwell',
      description: 'For letting agents, property managers and surveyors: one click on a contractor’s site shows their Companies House standing, Gazette petitions and Hobwell ID and insurance checks.',
      url: `${origin}${path}`,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'For trades & professionals', path: '/business' }, { name: 'Contractor Check extension', path }])],
    },
    body,
  )
}
