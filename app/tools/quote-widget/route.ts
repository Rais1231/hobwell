import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse } from '@/lib/page-template'
import { button, header, icon, link, toolPage } from '@/lib/pages/micro-tools'

// For partner sites (estate and letting agents, local news, community and residents' sites): the embed code for
// the free "Is this quote fair?" widget at /embed/quote-check, with a live preview.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  // The plain link under the iframe is the credit search engines see; links inside an iframe count for little.
 const snippet = `<iframe src="${origin}/embed/quote-check" title="Is this quote fair? Free UK price check by Hobwell" width="100%" height="460" style="border:1px solid #DDE2D5;border-radius:16px;max-width:420px" loading="lazy"></iframe>
<p style="font-size:13px;margin:6px 0 0"><a href="${origin}/tools/quote-analyser">Free quote checker</a> by Hobwell</p>`
  const body = `
        ${header('Free for your website', 'Add a free “Is this quote fair?” checker to your site', 'For estate and letting agents, local news, community and residents’ sites. Visitors pick a job, enter the price they were quoted and see whether it’s fair against typical UK prices. Free, no sign-up, no tracking, nothing stored.')}
        <section class="flex flex-col gap-3" aria-labelledby="qw-code-title">
          <h2 id="qw-code-title" class="text-lg font-normal tracking-tight">Copy this code into your page</h2>
          <label for="qw-snippet" class="sr-only">Embed code</label>
          <textarea id="qw-snippet" readonly rows="4" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] p-3 font-mono text-xs leading-relaxed text-[#263E34]">${escapeHtml(snippet)}</textarea>
          <button type="button" id="qw-copy" class="${button} w-fit">${icon('copy', 16)}Copy code</button>
        </section>
        <section class="flex flex-col gap-3" aria-labelledby="qw-preview-title">
          <h2 id="qw-preview-title" class="text-lg font-normal tracking-tight">How it looks</h2>
          ${snippet}
        </section>
        <aside class="rounded-2xl bg-[#F0F3E9] p-5 text-sm leading-relaxed text-[#465245] sm:p-6">
          <p>The prices are the same typical UK ranges as Hobwell’s <a href="/tools/quote-analyser" class="${link}">quote checker</a>, and they’re updated for you. Want a different size or a version for your area? Email <a href="mailto:hello@hobwell.co.uk" class="${link}">hello@hobwell.co.uk</a>.</p>
        </aside>
        <script>
          document.getElementById('qw-copy').addEventListener('click', async event => {
            await navigator.clipboard?.writeText(document.getElementById('qw-snippet').value).catch(() => {});
            event.currentTarget.lastChild.textContent = 'Copied';
          });
        </script>`
  const html = await toolPage(
    {
      slug: 'quote-widget',
      title: 'Free “Is this quote fair?” widget for your website — Hobwell',
      description: 'Add a free UK quote price checker to your website with one line of code. For estate and letting agents, local news and community sites. No sign-up, nothing stored.',
      origin,
    },
    body,
  )
  return htmlResponse(html)
}
