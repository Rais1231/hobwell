import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'

// /quote-links-extension: the Hobwell quote links Chrome extension (source in /extension). Once it's published, put
// its Chrome Web Store address here and the page offers that instead of the download.
const CHROME_STORE_URL = ''
const DOWNLOAD = '/hobwell/downloads/hobwell-quote-links-extension.zip'

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const button = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1B3B30] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2'

export async function quoteExtensionPage(origin: string) {
  const template = await loadTemplate('town')
  const path = '/quote-links-extension'
  const steps: [string, string][] = [
    ['Highlight the quote you’ve written', 'In Gmail, WhatsApp Web, Xero, QuickBooks or anywhere else, e.g. “New consumer unit and testing: £650 + VAT”.'],
    ['Right-click and choose “Make a Hobwell quote link”', 'Your Hobwell dashboard opens with the job, details and price filled in.'],
    ['Check it, create the link and send it', 'Use Send on WhatsApp or Email, or paste the link into the conversation you were already in.'],
  ]
  const install = CHROME_STORE_URL
    ? `<a href="${escapeHtml(CHROME_STORE_URL)}" rel="noopener" class="${button}">Add to Chrome${icon('arrow-right', 16)}</a>`
    : `<a href="${DOWNLOAD}" download class="${button}">${icon('download', 16)}Download the extension</a>
        <ol class="mt-5 flex max-w-2xl list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-[#4E5B4C]">
          <li>Unzip the download into a folder you’ll keep.</li>
          <li>In Chrome, open <code class="rounded bg-[#F0F3E9] px-1.5 py-0.5 text-sm text-[#263E34]">chrome://extensions</code> and switch on <strong class="font-medium text-[#263E34]">Developer mode</strong> (top right).</li>
          <li>Click <strong class="font-medium text-[#263E34]">Load unpacked</strong> and choose the folder.</li>
        </ol>
        <p class="mt-3 max-w-2xl text-sm text-[#4E5B4C]">It’ll be in the Chrome Web Store soon, which makes this one click.</p>`

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'For trades & professionals', href: '/business' }, { name: 'Quote links extension' }])}
      <section class="pb-12 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#4E5B4C]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>For tradespeople</p>
        <h1 class="mt-4 max-w-2xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-5xl">Turn any quote you’ve typed into a link customers can accept.</h1>
        <p class="mt-5 max-w-xl text-pretty text-[17px] leading-relaxed text-[#4E5B4C]">Keep writing quotes where you already do. Highlight one, right-click, and send a Hobwell quote link that shows your checks and lets the customer accept it with their email. Free, with no fee, ever.</p>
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
          <p class="mt-3 text-[15px] leading-relaxed text-[#4E5B4C]">Only the text you highlight and choose to send. It can’t read your pages, messages or emails, adds nothing to WhatsApp or Gmail, and has no access to your accounts. Its only permission is the right-click menu.</p>
        </div>
        <div>
          <h2 class="text-2xl font-normal tracking-tight">On your phone</h2>
          <p class="mt-3 text-[15px] leading-relaxed text-[#4E5B4C]">On Android, install Hobwell from your browser’s menu (“Add to Home screen”). Then share a quote from WhatsApp or anywhere else to Hobwell, and it opens with the quote filled in. On any phone, you can also paste a quote into <a href="/trade#quote-links" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">your quote links</a>.</p>
        </div>
      </section>`

  return renderPage(
    template,
    {
      title: 'Hobwell quote links for Chrome: turn any quote into a link customers accept — Hobwell',
      description: 'Highlight a quote in Gmail, WhatsApp Web or Xero, right-click, and send a Hobwell quote link that shows your checks. Free, and it only sees the text you choose.',
      url: `${origin}${path}`,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'For trades & professionals', path: '/business' }, { name: 'Quote links extension', path }])],
    },
    body,
  )
}
