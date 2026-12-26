import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { button, header, link, quiet } from '@/lib/pages/micro-tools'

// /partners: for estate and letting agents and other local businesses whose clients hire trades. Pages are set up by
// staff (admin, "Agent partners"), so the ask is an email: there's no self-serve sign-up to abuse.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const ask = `mailto:hello@hobwell.co.uk?subject=${encodeURIComponent('A free check page for our clients')}&body=${encodeURIComponent('Agency name:\nWebsite:\nTown:\n')}`
  const point = (title: string, text: string) => `<li class="flex flex-col gap-1.5 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5"><p class="text-[15px] text-[#263E34]">${title}</p><p class="text-sm leading-relaxed text-[#4E5B4C]">${text}</p></li>`
  const body = `<div class="flex flex-col gap-10 py-10">
    ${header('For estate and letting agents', 'A free builder check for your clients, in your name', 'Buyers, tenants and landlords ask you who to use. Give them a page with your name on it where they can check a company’s official record and whether a quote is fair, before they pay anyone a deposit.')}
    <div class="flex flex-wrap gap-3"><a href="${ask}" class="${button}">Ask for your page</a><a href="/partners/your-agency" class="${quiet}">See an example</a></div>

    <section aria-labelledby="pa-get" class="flex flex-col gap-4">
      <h2 id="pa-get" class="text-lg font-normal tracking-tight">What you get</h2>
      <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        ${point('A page in your name', 'hobwell.co.uk/partners/your-agency, with the company check, the quote price check and a free way to get quotes. Link it from your emails, move-in packs and website.')}
        ${point('Numbers you can use', 'Each month we can tell you how many of your clients used it: visits, company checks, quote checks and jobs posted.')}
        ${point('Free, with nothing to sign', 'No fee, no contract and no commission. Ask us to take it down whenever you like.')}
      </ul>
    </section>

    <section aria-labelledby="pa-not" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 sm:p-6">
      <h2 id="pa-not" class="text-lg font-normal tracking-tight">What it isn’t</h2>
      <p class="max-w-3xl text-[15px] leading-relaxed text-[#4E5B4C]">It isn’t a recommendation. The page says clearly that neither you nor Hobwell is recommending any business, and that the check shows public records. It also doesn’t change your own duties: if you arrange work for a landlord, your usual checks still apply. Company facts come from Companies House. Hobwell confirms ID and insurance only for businesses with a Hobwell record.</p>
    </section>

    <section aria-labelledby="pa-widget" class="flex flex-col gap-2">
      <h2 id="pa-widget" class="text-lg font-normal tracking-tight">Rather have it on your own site?</h2>
      <p class="max-w-2xl text-[15px] leading-relaxed text-[#4E5B4C]">Add the free <a href="/tools/quote-widget" class="${link}">“Is this quote fair?” widget</a> with one line of code. Questions? <a href="mailto:hello@hobwell.co.uk" class="${link}">hello@hobwell.co.uk</a></p>
    </section>
  </div>`
  const html = renderPage(
    await loadTemplate('town'),
    { title: 'A free builder check for your clients — Hobwell for estate and letting agents', description: 'A free page in your agency’s name where buyers, tenants and landlords can check a builder’s official record and whether a quote is fair. No fee, no contract.', url: `${origin}/partners` },
    body,
  )
  return htmlResponse(html)
}
