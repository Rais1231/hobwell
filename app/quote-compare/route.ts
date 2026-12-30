import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { quoteJobs } from '@/lib/quote-check'

// "Compare quotes" (lib/quote-compare.ts): two or three quotes for the same job side by side: which is fairly
// priced, what each leaves out, and which company is safest. The browser reads PDFs and runs the wording checks
// (public/hobwell/quote-compare.js); the server checks the companies and prices. Nothing is kept.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const jobs = await quoteJobs()
  const options = jobs.map(j => `<option value="${escapeHtml(j.slug)}">${escapeHtml(j.name)}</option>`).join('')
  const slot = (n: number, letter: string) => `
          <fieldset class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5" data-slot="${n}">
            <legend class="sr-only">Quote ${letter}</legend>
            <p class="font-['Plus_Jakarta_Sans'] text-lg font-medium tracking-tight text-[#1B3B30]">Quote ${letter}${n === 2 ? ' <span class="text-sm font-normal text-[#465245]">(optional)</span>' : ''}</p>
            <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#929E73] bg-[#FAF9F6] px-4 py-3 text-sm text-[#263E34] transition hover:bg-[#F0F3E9]">
              <i data-lucide="file-up" class="h-4 w-4 text-[#244B3D]"></i>
              <span data-file-label>Add the PDF</span>
              <input type="file" accept="application/pdf,.pdf" class="sr-only" data-file>
            </label>
            <label class="text-sm text-[#465245]" for="cq-text-${n}">Or paste the quote</label>
            <textarea id="cq-text-${n}" rows="6" data-text class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2 text-sm leading-relaxed text-[#263E34] outline-none focus:border-[#929E73]" placeholder="Paste the whole quote, from the email or WhatsApp"></textarea>
          </fieldset>`
  const body = `
      <section class="pb-10 pt-6">
        <p class="text-xs uppercase tracking-widest text-[#465245]">Compare quotes</p>
        <h1 class="mt-3 max-w-3xl text-balance text-4xl font-normal leading-tight tracking-tight sm:text-5xl">Two or three quotes? See which one to trust.</h1>
        <p class="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-[#465245]">Add the quotes you’ve been given, from anywhere. Hobwell puts them side by side: whether each price is fair, what each one leaves out, and how each company stands on the official register.</p>
      </section>

      <form id="cq-form" class="flex flex-col gap-5" novalidate>
        <div class="max-w-md">
          <label for="cq-job" class="text-sm text-[#465245]">What’s the job? (optional, for a fairer price check)</label>
          <select id="cq-job" class="mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2.5 text-[15px] text-[#263E34] outline-none focus:border-[#929E73]"><option value="">Work it out from the quotes</option>${options}</select>
        </div>
        <div class="grid gap-4 lg:grid-cols-3">${slot(0, 'A')}${slot(1, 'B')}${slot(2, 'C')}</div>
        <p class="text-sm leading-relaxed text-[#465245]">PDFs are read on your device. Only the text is sent to check the companies and prices, and nothing is kept.</p>
        <div class="flex flex-wrap items-center gap-4">
          <button id="cq-submit" type="submit" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#244B3D] px-6 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60"><i data-lucide="columns-3" class="h-4 w-4"></i>Compare them</button>
          <p id="cq-status" role="status" aria-live="polite" class="text-[15px] leading-relaxed text-[#465245]"></p>
        </div>
      </form>

      <section id="cq-result" hidden aria-labelledby="cq-result-title" class="mt-12">
        <h2 id="cq-result-title" class="text-balance text-3xl font-normal tracking-tight">Side by side</h2>
        <p id="cq-summary" class="mt-3 max-w-3xl text-lg leading-relaxed text-[#263E34]"></p>
        <div id="cq-columns" class="mt-6 grid gap-4 lg:grid-cols-3"></div>
        <div class="mt-10 flex flex-col gap-4 rounded-2xl bg-[#244B3D] p-6 text-[#FFFFFF] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h3 class="text-balance text-2xl font-normal tracking-tight">Not sure about any of them?</h3>
            <p class="mt-2 max-w-xl text-[15px] leading-relaxed text-[#E4EADB]">Get up to three more quotes from local trades whose ID and insurance Hobwell has checked. Free, and your number stays private until you choose.</p>
          </div>
          <a id="cq-brief" href="/brief?utm_source=quote-compare" class="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-[#FFFFFF] px-6 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] sm:self-center">Get checked quotes<i data-lucide="arrow-right" class="h-4 w-4"></i></a>
        </div>
      </section>

      <script src="/hobwell/quote-rules.js"></script>
      <script src="/hobwell/quote-compare.js" type="module"></script>`
  const template = await loadTemplate('town')
  return htmlResponse(
    renderPage(
      template,
      {
        title: 'Compare builder quotes side by side — Hobwell',
        description: 'Add two or three quotes for the same job and see which price is fair, what each leaves out, and how each company stands at Companies House. Free, and nothing is kept.',
        url: `${origin}/quote-compare`,
      },
      body,
    ),
  )
}
