import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'

// "Survey to quotes" (lib/survey-check.ts): a buyer drops in their house survey and gets the work it points to, with
// typical prices, a sheet to send their estate agent, and a brief for each job. The PDF is read in the browser
// (public/hobwell/survey-check.js); only its text is sent, and nothing is kept.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const body = `
      <section class="pb-10 pt-6">
        <p class="text-xs uppercase tracking-widest text-[#4E5B4C]">For house buyers</p>
        <h1 class="mt-3 max-w-3xl text-balance text-4xl font-normal leading-tight tracking-tight sm:text-5xl">Your survey found problems. Here’s what they’ll cost to put right.</h1>
        <p class="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-[#4E5B4C]">Add your house survey and Hobwell lists the work it points to, with typical UK prices. Use it to renegotiate before you exchange, then send each job to checked local trades when you move in.</p>
      </section>

      <section aria-labelledby="sc-add-title" class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-6 sm:p-8">
        <h2 id="sc-add-title" class="text-xl font-normal tracking-tight">Add your survey</h2>
        <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#4E5B4C]">A RICS Level 2 or 3 survey, a HomeBuyer Report or a building survey, as a PDF. It’s read on your device: only the text is sent to be checked, and Hobwell keeps nothing.</p>
        <form id="sc-form" class="mt-5 flex flex-col gap-4" novalidate>
          <label for="sc-file" class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#929E73] bg-[#FAF9F6] px-6 py-10 text-center transition hover:bg-[#F0F3E9]">
            <i data-lucide="file-text" class="h-6 w-6 text-[#244B3D]"></i>
            <span id="sc-file-label" class="text-[15px] text-[#263E34]">Choose your survey PDF</span>
            <span class="text-sm text-[#4E5B4C]">Up to 40 MB</span>
          </label>
          <input id="sc-file" type="file" accept="application/pdf,.pdf" class="sr-only">
          <details class="text-[15px] text-[#4E5B4C]">
            <summary class="cursor-pointer text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Or paste the text instead</summary>
            <label for="sc-text" class="sr-only">Survey text</label>
            <textarea id="sc-text" rows="8" class="mt-3 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3 py-2 text-sm leading-relaxed text-[#263E34] outline-none focus:border-[#929E73]" placeholder="Paste the sections of your survey that describe the problems"></textarea>
          </details>
          <div class="flex flex-wrap items-center gap-4">
            <button id="sc-submit" type="submit" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#244B3D] px-6 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60">Read my survey</button>
            <p id="sc-status" role="status" aria-live="polite" class="text-[15px] leading-relaxed text-[#4E5B4C]"></p>
          </div>
        </form>
      </section>

      <section id="sc-result" hidden aria-labelledby="sc-result-title" class="mt-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs uppercase tracking-widest text-[#4E5B4C]">Cost of putting it right</p>
            <h2 id="sc-result-title" class="mt-2 text-balance text-3xl font-normal tracking-tight"></h2>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="sc-copy" type="button" class="inline-flex items-center gap-2 rounded-xl border border-[#DDE2D5] px-3.5 py-2 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]"><i data-lucide="copy" class="h-4 w-4"></i><span>Copy for your estate agent</span></button>
            <button id="sc-print" type="button" class="inline-flex items-center gap-2 rounded-xl border border-[#DDE2D5] px-3.5 py-2 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]"><i data-lucide="printer" class="h-4 w-4"></i>Print or save as PDF</button>
          </div>
        </div>
        <p id="sc-total" class="mt-4 max-w-2xl text-lg leading-relaxed text-[#263E34]"></p>
        <ol id="sc-items" class="mt-6 flex flex-col gap-3"></ol>
        <div class="mt-8 rounded-2xl bg-[#F0F3E9] p-6">
          <h3 class="text-lg font-normal tracking-tight">Before you renegotiate</h3>
          <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#263E34]">These are typical UK prices for each kind of job, not quotes for your house. Sellers and their agents take real quotes more seriously, so for the biggest items, ask a checked trade to look and quote before you agree a new price. Anything marked “Get it checked” needs a specialist to say what’s wrong first.</p>
        </div>
      </section>

      <script src="/hobwell/survey-check.js" type="module" data-origin="${origin}"></script>`
  const template = await loadTemplate('town')
  return htmlResponse(
    renderPage(
      template,
      {
        title: 'Survey to quotes: what your house survey will cost to fix — Hobwell',
        description: 'Add your RICS or HomeBuyer survey and see the work it points to with typical UK prices, a sheet for your estate agent, and checked local trades to quote.',
        url: `${origin}/survey-check`,
      },
      body,
    ),
  )
}
