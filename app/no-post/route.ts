import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { button, field, header, link } from '@/lib/pages/micro-tools'
import { optOut } from '@/lib/postcards'
import { clientIp, limited } from '@/lib/rate-limit'

// /no-post: printed on every Hobwell postcard. A business enters its company number and is never sent another.
// A plain form, so it works without JavaScript on any phone.

async function page(req: Request, state: 'form' | 'done' | 'invalid' | 'busy', number = '') {
  const origin = siteOrigin(req)
  const message =
    state === 'done'
      ? `<p role="status" class="rounded-2xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#263E34]">Done. We won’t post anything to company ${escapeHtml(number)} again. Sorry for the bother.</p>`
      : state === 'invalid'
        ? '<p role="alert" class="text-sm text-[#7A2E22]">That isn’t a company number. It’s 8 characters, like 04711331 or SC123456, and it’s on the postcard next to the web address.</p>'
        : state === 'busy'
          ? '<p role="alert" class="text-sm text-[#7A2E22]">Too many tries. Please wait a few minutes and try again.</p>'
          : ''
  const body = `<div class="flex flex-col gap-8 py-10"><div class="flex w-full max-w-xl flex-col gap-6">
    ${header('Post from Hobwell', 'Stop post from Hobwell', 'Got one of our postcards and would rather not get another? Enter your company number and we’ll take you off the list for good.')}
    ${message}
    ${state === 'done' ? '' : `<form method="post" action="/no-post" class="flex flex-col gap-4">
      <label class="flex flex-col text-sm text-[#4E5B4C]">Company number<input name="number" required maxlength="10" autocomplete="off" autocapitalize="characters" value="${escapeHtml(number)}" placeholder="e.g. 04711331" class="${field} max-w-xs"></label>
      <button type="submit" class="${button}">Stop post</button>
    </form>`}
    <p class="text-sm leading-relaxed text-[#4E5B4C]">We only post to companies’ registered office addresses from Companies House, and only to new trade businesses in the towns we cover. Questions? <a href="mailto:hello@hobwell.co.uk" class="${link}">hello@hobwell.co.uk</a>. See our <a href="/privacy" class="${link}">privacy notice</a>.</p>
  </div></div>`
  const html = renderPage(await loadTemplate('town'), { title: 'Stop post from Hobwell', description: 'Take your company off Hobwell’s postcard list.', url: `${origin}/no-post` }, body)
  return htmlResponse(html.replace('<head>', '<head><meta name="robots" content="noindex">'))
}

export async function GET(req: Request) {
  return page(req, 'form')
}

export async function POST(req: Request) {
  if (await limited(`no-post:${clientIp(req)}`, 20)) return page(req, 'busy')
  const form = await req.formData().catch(() => null)
  const raw = String(form?.get('number') ?? '').slice(0, 20)
  if (!(await optOut(raw))) return page(req, 'invalid', raw)
  return page(req, 'done', raw.trim().toUpperCase())
}
