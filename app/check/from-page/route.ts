import { getProfile, normaliseNumber } from '@/lib/check/companies-house'
import { siteOrigin } from '@/lib/check/public-report'
import { matchOnRegister } from '@/lib/check/shared-page'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'

// Where the "Check with Hobwell" bookmarklet (lib/bookmarklet.ts) lands, with what it read on the page:
//   n     company numbers on the page          name, pc  the business's name and postcode
//   vat   a VAT number                         gas       a Gas Safe number
//   ed    the domain of the page's email links url       the page itself
// One company number opens its check (carrying vat and gas, which the check page shows under "Found on their
// page"); several give a short choice; none falls back to the name and postcode, then the email domain's website,
// then the page itself.
const OWN = new Set(['17643305'])
const FREE_MAIL = /(^|\.)(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|aol|btinternet|sky|virginmedia|talktalk|protonmail)\.[a-z.]+$/i
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/

const go = (path: string) => new Response(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } })

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams
  const numbers = [...new Set((p.get('n') ?? '').split(',').slice(0, 5).map(n => normaliseNumber(n.trim())).filter((n): n is string => !!n && !OWN.has(n)))]
  const name = (p.get('name') ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)
  const postcode = (p.get('pc') ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 10) || null
  const vat = (p.get('vat') ?? '').replace(/\D/g, '').slice(0, 9)
  const gas = (p.get('gas') ?? '').replace(/\D/g, '').slice(0, 7)
  const emailDomain = (p.get('ed') ?? '').toLowerCase().slice(0, 100)
  const page = (p.get('url') ?? '').slice(0, 500)
  // "Gas Safe registered: 123456" can read like a company number on the page.
  const companies = gas ? numbers.filter(n => n.replace(/^0+/, '') !== gas) : numbers
  const found = new URLSearchParams({ utm_source: 'bookmarklet', utm_medium: 'browser', ...(vat.length === 9 ? { vat } : {}), ...(gas.length >= 6 ? { gas } : {}) })
  const checkOf = (n: string) => `/check/${n}?${found}`

  if (companies.length === 1) return go(checkOf(companies[0]))
  if (companies.length > 1) return choose(req, companies, checkOf)
  if (name.length >= 2) {
    const number = await matchOnRegister({ name, postcode, telephone: null, number: null, website: null }).catch(() => null)
    if (number && !OWN.has(number)) return go(checkOf(number))
  }
  if (DOMAIN.test(emailDomain) && !FREE_MAIL.test(emailDomain)) return go(`/check?site=${encodeURIComponent(`https://${emailDomain}`)}&utm_source=bookmarklet`)
  if (/^https?:\/\//i.test(page)) return go(`/check?site=${encodeURIComponent(page)}&utm_source=bookmarklet`)
  return go(name ? `/check?q=${encodeURIComponent(name)}&utm_source=bookmarklet` : '/check?utm_source=bookmarklet')
}

async function choose(req: Request, numbers: string[], checkOf: (n: string) => string) {
  const profiles = await Promise.all(numbers.map(async n => ({ n, profile: await getProfile(n).catch(() => null) })))
  const items = profiles.map(({ n, profile }) => {
    const p = profile && 'ok' in profile && profile.ok ? profile.data : null
    return `<li><a href="${escapeHtml(checkOf(n))}" class="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-4 transition hover:border-[#929E73]"><span class="text-[#263E34]">${escapeHtml(p?.company_name ?? `Company ${n}`)}</span><span class="text-sm text-[#4E5B4C]">${escapeHtml(n)}${p?.company_status ? ` · ${escapeHtml(p.company_status)}` : ''}</span></a></li>`
  })
  const body = `
      <section class="pb-16 pt-6">
        <p class="text-xs uppercase tracking-widest text-[#4E5B4C]">From the page you were on</p>
        <h1 class="mt-3 max-w-2xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">That page mentions more than one company. Which one are you hiring?</h1>
        <p class="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4E5B4C]">It’s usually the one in the footer, next to “Registered in England and Wales”. A web designer’s or a supplier’s company can appear too.</p>
        <ul class="mt-8 flex max-w-2xl flex-col gap-3">${items.join('')}</ul>
      </section>`
  const template = await loadTemplate('town')
  return htmlResponse(renderPage(template, { title: 'Which company? — Hobwell', description: 'Choose the company to check.', url: `${siteOrigin(req)}/check/from-page`, noindex: true }, body))
}
