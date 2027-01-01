import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse } from '@/lib/page-template'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// For partner sites (estate and letting agents, local news, community and residents' sites): the embed code for the
// free "Is this quote fair?" widget at /embed/quote-check, with a live preview. New design since 31 Dec 2026
// (runs/2026-12-31-tool-pages.md). The snippet itself is unchanged: partners have already pasted it.
export async function GET(req: Request) {
  const origin = siteOrigin(req)
  // The plain link under the iframe is the credit search engines see; links inside an iframe count for little.
  const snippet = `<iframe src="${origin}/embed/quote-check" title="Is this quote fair? Free UK price check by Hobwell" width="100%" height="460" style="border:1px solid #DDE2D5;border-radius:16px;max-width:420px" loading="lazy"></iframe>
<p style="font-size:13px;margin:6px 0 0"><a href="${origin}/tools/quote-analyser">Free quote checker</a> by Hobwell</p>`
  const body = `
    ${toolHero('Free for your website', 'Add a free “Is this quote fair?” checker to your site', 'For estate and letting agents, local news, community and residents’ sites. Visitors pick a job, enter the price they were quoted and see if it’s fair against typical UK prices. Free, with no sign-up. It tracks nothing and stores nothing.')}
    <section class="section section--short" aria-labelledby="qw-code-title">
      <div class="container grid top">
        <div class="span-7 stack gap-3">
          <h2 id="qw-code-title" class="h2">Copy this code into your page</h2>
          <div class="field">
            <label for="qw-snippet">Embed code</label>
            <textarea id="qw-snippet" class="code-box" readonly rows="5">${escapeHtml(snippet)}</textarea>
          </div>
          <div><button type="button" id="qw-copy" class="btn btn-main">Copy the code</button></div>
          <p id="qw-status" class="hint" role="status"></p>
          <p>The prices are the same typical UK ranges as Hobwell’s <a class="link" href="/tools/quote-analyser">quote checker</a>, and they update by themselves. Want a different size or a version for your area? Email <a class="link" href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a>.</p>
        </div>
        <div class="span-5 stack gap-2">
          <h2 id="qw-preview-title" class="h3">How it looks</h2>
          ${snippet}
        </div>
      </div>
    </section>`
  const script = `<script>
    document.getElementById('qw-copy').addEventListener('click', async event => {
      const button = event.currentTarget;
      const ok = await navigator.clipboard?.writeText(document.getElementById('qw-snippet').value).then(() => true).catch(() => false);
      document.getElementById('qw-status').textContent = ok ? 'Copied. Paste it into your page’s HTML.' : 'Couldn’t copy here. Select the code and copy it.';
      if (ok) { button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy the code'; }, 1500); }
    });
  </script>`
  return htmlResponse(
    newToolPage(
      {
        slug: 'quote-widget',
        name: '“Is this quote fair?” widget',
        title: 'Free “Is this quote fair?” widget for your website | Hobwell',
        description: 'Add a free UK quote price checker to your website with one piece of code. For estate and letting agents, local news and community sites. No sign-up, nothing stored.',
      },
      body,
      script,
    ),
  )
}
