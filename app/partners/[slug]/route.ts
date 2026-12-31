import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { button, field, link, quiet } from '@/lib/pages/micro-tools'
import { countVisit, getPartner } from '@/lib/partners'
import { quoteJobs } from '@/lib/quote-check'
import { clientIp, limited } from '@/lib/rate-limit'

// /partners/<slug>: the free check page an agent sends clients to (lib/partners.ts). Noindex: it's the same tools as
// /check and /quote-check, in the agent's name, and shouldn't compete with them in search.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const origin = siteOrigin(req)
  const partner = await getPartner((await params).slug)
  if (!partner) return Response.redirect(`${origin}/partners`, 302)
  if (!(await limited(`partner-visit:${clientIp(req)}`, 60))) await countVisit(partner.slug).catch(() => null)

  const name = escapeHtml(partner.name)
  const go = `/partners/${encodeURIComponent(partner.slug)}/go`
  const jobs = await quoteJobs()
  const options = jobs.map(j => `<option value="${escapeHtml(j.slug)}">${escapeHtml(j.name)}</option>`).join('')
  const label = 'mb-1.5 block text-sm text-[#263E34]'

  const body = `<div class="flex flex-col gap-10 py-10">
    <header class="flex max-w-2xl flex-col gap-4">
      <p class="text-xs uppercase tracking-widest text-[#465245]">Shared with you by ${name}</p>
      <h1 class="font-['Plus_Jakarta_Sans'] text-3xl font-normal leading-tight tracking-tight text-balance text-[#263E34] sm:text-4xl">Check a builder before you hire them</h1>
      <p class="text-[15px] leading-relaxed text-[#465245] text-pretty">Moving in, letting out or getting a property ready? Before you pay anyone a deposit, see what the official records say about the company, and whether the price you’ve been quoted is in line with typical UK prices. Free, with no sign-up.</p>
    </header>

    <div class="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="pc-company" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
        <h2 id="pc-company" class="text-lg font-normal tracking-tight text-[#263E34]">Check the company</h2>
        <form action="${go}" method="get" role="search" class="flex flex-col gap-3">
          <input type="hidden" name="to" value="check">
          <label for="pc-q" class="${label}">Company name or number</label>
          <input id="pc-q" name="q" required maxlength="80" autocomplete="off" spellcheck="false" placeholder="e.g. Smith Roofing Ltd" class="${field} mt-0">
          <button type="submit" class="${button}">Check the company</button>
        </form>
        <p class="text-sm leading-relaxed text-[#465245]">Flags a company that’s closed or being struck off, has an insolvency history, is behind with its accounts, or whose directors ran companies that failed.</p>
      </section>

      <section aria-labelledby="pc-quote" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
        <h2 id="pc-quote" class="text-lg font-normal tracking-tight text-[#263E34]">Check a quote</h2>
        <form action="${go}" method="get" class="flex flex-col gap-3">
          <input type="hidden" name="to" value="quote">
          <div><label for="pc-job" class="${label}">The job</label><select id="pc-job" name="job" class="${field} mt-0">${options}</select></div>
          <div><label for="pc-price" class="${label}">They quoted (£)</label><input id="pc-price" name="price" type="number" inputmode="decimal" required min="1" max="100000" step="1" placeholder="e.g. 140" class="${field} mt-0 tabular-nums"></div>
          <button type="submit" class="${button}">Check the price</button>
        </form>
      </section>
    </div>

    <section aria-labelledby="pc-need" class="flex flex-col items-start gap-3 rounded-2xl bg-[#F0F3E9] p-5 sm:p-6">
      <h2 id="pc-need" class="text-lg font-normal tracking-tight text-[#263E34]">Need someone for a job?</h2>
      <p class="max-w-2xl text-[15px] leading-relaxed text-[#465245]">Describe it and get quotes from local professionals whose ID and insurance Hobwell has checked. Free, and you choose who to hire.</p>
      <a href="${go}?to=brief" class="${quiet} bg-[#FFFFFF]">Post a job for free</a>
    </section>

    <p class="max-w-3xl text-xs leading-relaxed text-[#465245]">${name} shares this page as a free tool. It isn’t a recommendation of any business by ${name} or by Hobwell, and it doesn’t replace anyone’s own checks or duties. Company facts come from Companies House. Hobwell confirms ID and insurance only for businesses with a Hobwell record, so ask anyone else for proof. Provided by Hobwell Ltd. <a href="/privacy" class="${link}">Privacy</a> · <a href="/partners" class="${link}">Want a page like this for your business?</a></p>
  </div>`

  const html = renderPage(await loadTemplate('town'), { title: `Free builder and quote check from ${partner.name} — Hobwell`, description: `${partner.name} shares this free check: see a company’s official record and whether a quote is fair, before you pay a deposit.`, url: `${origin}/partners/${partner.slug}` }, body)
  return htmlResponse(html.replace('<head>', '<head><meta name="robots" content="noindex">'))
}
