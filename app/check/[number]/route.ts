import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { normaliseNumber } from '@/lib/check/companies-house'
import { companyContextHtml } from '@/lib/check/company-context'
import { coveredDistricts } from '@/lib/check/coverage'
import { inDemand, lookupCount } from '@/lib/check/demand'
import { companyExtrasHtml, companyFaq } from '@/lib/check/company-faq'
import { latestPetition } from '@/lib/gazette'
import { qualifies } from '@/lib/check/local-companies'
import { placeForDistrict, tradesForSic } from '@/lib/check/local-links'
import { niceName, publicReport, siteOrigin, withRecord, type PublicReport } from '@/lib/check/public-report'
import { buildReport, type Report } from '@/lib/check/report'
import { workRecordsHtml } from '@/lib/pages/work-records'
import { pageLimited } from '@/lib/verified-crawler'
import { checkResultLoadingHead, checkResultPage, checkResultParts, type CheckResultSeo } from '@/lib/pages/check-result'
import { busyPage, notFoundPage, unavailablePage } from '@/lib/pages/error-pages'
import { workRecords } from '@/lib/signoffs'

// Serves /check/[number] with the company's title, description, share preview and report already in the HTML,
// so search engines and link previews can read it. The page then renders from the embedded data without refetching.

let template: Promise<string> | null = null
const loadTemplate = () => (template ??= readFile(path.join(process.cwd(), 'public', 'hobwell', 'check.html'), 'utf8'))

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)

// JSON inside a <script> tag: escape anything that could close the tag or start a comment.
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string) {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(value)}">`
  const pattern = new RegExp(`<meta ${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="[^"]*">`)
  // Replacer functions, so a "$" in a company name is inserted literally rather than read as a replacement pattern.
  return pattern.test(html) ? html.replace(pattern, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`)
}

function fillText(html: string, id: string, text: string) {
  return html.replace(new RegExp(`(<[a-z0-9]+ id="${id}"[^>]*>)(</[a-z0-9]+>)`), (_, open: string, close: string) => `${open}${escapeHtml(text)}${close}`)
}

/** Name first, since people search by business name; the number tells apart companies with similar names. */
// Titles over 65 characters get cut off in search results (W-048), so a long one drops the year first, then the
// town. Titles that already fit are unchanged (Rais, 1 Jan 2027: runs/2027-01-01-check-pages.md).
const TITLE_MAX = 65
const pageTitle = (r: Pick<PublicReport, 'name' | 'number' | 'sheet'>) => {
  const name = niceName(r.name)
  const town = r.sheet.office?.split(',')[0]?.trim()
  const year = r.sheet.incorporated?.slice(0, 4)
  const build = (withTown: boolean, withYear: boolean) =>
    `${name}${withTown && town ? `, ${town}` : ''}: company check${withYear && year ? ` (est. ${year})` : ''} | Hobwell`
  return [build(true, true), build(true, false), build(false, false)].find(t => t.length <= TITLE_MAX) ?? build(false, false)
}

/** Status, incorporation year, area and Hobwell verification, in the order a searcher scans for them. */
function describe(r: PublicReport) {
  const year = r.sheet.incorporated?.slice(0, 4)
  const facts = `${niceName(r.name)} (${r.number}): ${r.status.toLowerCase()} limited company${r.sheet.office ? ` in ${r.sheet.office}` : ''}${year ? `, incorporated ${year}` : ''}.`
  const verified = r.hobwellRecord ? 'Verified on Hobwell: ID and insurance checked.' : 'Not yet verified by Hobwell.'
  // What people search before hiring a gas or electrical firm, answered honestly: how to check it, not a claim.
  const registration = r.hobwellRecord ? null : r.sic.some(code => code.startsWith('4322')) ? 'How to check its Gas Safe registration.' : r.sic.some(code => code.startsWith('4321')) ? 'How to check its electrical registration.' : null
  // Kept near Google's ~160-character snippet, with the facts searchers scan for first.
  return `${facts} ${verified} ${registration ?? 'Free Companies House check.'}`
}

// The check page template carries its own canonical link, so swap it rather than adding a second.
const withCanonical = (html: string, url: string) => {
  const tag = `<link rel="canonical" href="${escapeHtml(url)}">`
  return /<link rel="canonical" href="[^"]*">/.test(html) ? html.replace(/<link rel="canonical" href="[^"]*">/, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`)
}

/**
 * Indexed only for the curated set (active, in a sector Hobwell serves, registered in a covered area), or a
 * company a checked business on Hobwell has claimed, while it's still trading. Everything else: noindex, follow.
 * The sitemap lists exactly the same set (app/sitemap.ts), so it never points at a noindex page.
 */
const isIndexed = (r: PublicReport) => r.curated || (Boolean(r.hobwellRecord) && r.trading)

/** The full report for one company, with its "About this company" section if the page is indexed. */
async function fullReport(number: string, report: Report) {
  const base = await withRecord(publicReport(number, report))
  // Also curated: companies in a town that has joined through coverage, or that enough people have looked up.
  // Both still have to pass the same register test (active, 2+ years, a sector Hobwell serves).
  const extended = !base.curated && qualifies(report.profile) && ((await coveredDistricts().catch(() => new Set<string>())).has(base.outward ?? '') || (await inDemand(number)))
  const r = extended ? { ...base, curated: true } : base
  // Work records signed off by customers, when a listed business has claimed this company.
  const records = r.hobwellRecord ? await workRecords({ companyNumber: r.number, limit: 10 }).catch(() => []) : []
  const recordsHtml = workRecordsHtml(records)
  const contextHtml = isIndexed(r) ? await companyContextHtml(r) : null
  const [lookups, petition] = await Promise.all([r.trading ? lookupCount(number) : Promise.resolve(0), r.active ? latestPetition(number) : Promise.resolve(null)])
  const extrasHtml = companyExtrasHtml(r, { indexed: isIndexed(r), lookups, petition, watchLink: !NEW_DESIGN })
  const rWithPetition = petition ? { ...r, petition } : r
  return contextHtml || recordsHtml || extrasHtml ? { ...rWithPetition, contextHtml: `${contextHtml ?? ''}${extrasHtml}${recordsHtml}` } : rWithPetition
}

function render(html: string, origin: string, r: PublicReport) {
  const name = niceName(r.name)
  const title = pageTitle(r)
  const description = describe(r)
  const url = `${origin}/check/${r.number}`
  const image = `${origin}/check/${r.number}/og`

  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
  out = setMeta(out, 'name', 'description', description)
  out = setMeta(out, 'property', 'og:type', 'article')
  out = setMeta(out, 'property', 'og:title', `${name}: ${r.label}`)
  out = setMeta(out, 'property', 'og:description', description)
  out = setMeta(out, 'property', 'og:url', url)
  out = setMeta(out, 'property', 'og:image', image)
  out = setMeta(out, 'name', 'twitter:title', `${name}: ${r.label}`)
  out = setMeta(out, 'name', 'twitter:description', description)
  out = setMeta(out, 'name', 'twitter:image', image)
  out = setMeta(out, 'property', 'og:image:alt', `${name}: ${r.label}`)
  out = withCanonical(out, url)
  // Open to everyone who searches for it, but only the curated set is indexed (links are still followed).
  out = setMeta(out, 'name', 'robots', isIndexed(r) ? 'index, follow' : 'noindex, follow')
  // In the HTML itself, so search engines read it without running the page's script.
  if (r.contextHtml) out = out.replace('<section id="compare"', () => `${r.contextHtml}\n          <section id="compare"`)

  // Home > Check a business > Plumbers in High Wycombe (or the town alone) > the company, from register facts only.
  const place = placeForDistrict(r.outward)
  const trade = tradesForSic(r.sic)[0]
  const local = place && trade ? { name: `${trade.plural} in ${place.name}`, item: `${origin}/${trade.slug}/${place.slug}` } : place?.kind === 'town' ? { name: place.name, item: `${origin}/${place.slug}` } : null
  const crumbs = [
    { name: 'Home', item: `${origin}/` },
    { name: 'Check a business', item: `${origin}/check` },
    ...(local ? [local] : []),
    { name, item: url },
  ]
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
  }
  // The company as the register describes it. No ratings or opening hours: Hobwell doesn't hold them, and
  // search engines penalise markup that claims what the page doesn't show.
  const town = r.sheet.office?.split(',')[0]?.trim()
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    legalName: r.name,
    identifier: { '@type': 'PropertyValue', propertyID: 'Companies House company number', value: r.number },
    ...(r.sheet.incorporated ? { foundingDate: r.sheet.incorporated } : {}),
    ...(town || r.outward ? { address: { '@type': 'PostalAddress', ...(town ? { addressLocality: town } : {}), ...(r.outward ? { postalCode: r.outward } : {}), addressCountry: 'GB' } } : {}),
    ...(r.officialUrl ? { sameAs: [r.officialUrl] } : {}),
    url,
  }
  // The same questions the page shows, so search results can show them too. Indexed pages only.
  const faq = isIndexed(r) ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: companyFaq(r, (r as { petition?: { published: string; url: string } }).petition ?? null).map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) } : null
  out = out.replace('</head>', () => `    <script type="application/ld+json">${safeJson(breadcrumbs)}</script>\n    <script type="application/ld+json">${safeJson(organization)}</script>\n${faq ? `    <script type="application/ld+json">${safeJson(faq)}</script>\n` : ''}  </head>`)

  // Show the report straight away instead of the search view and the loading message.
  out = out
    .replace('<div id="search-view">', '<div id="search-view" hidden="">')
    .replace('<div id="report-view" hidden="">', '<div id="report-view">')
    .replace('<div id="report-loading" role="status" class="', '<div id="report-loading" role="status" hidden="" class="')
    .replace('<article id="report" hidden="" ', '<article id="report" ')
  out = fillText(out, 'company-meta', `Company ${r.number} · ${r.status}`)
  out = fillText(out, 'company-name', name)
  out = fillText(out, 'verdict-label', r.label)
  out = fillText(out, 'verdict-summary', r.summary)

  return out.replace(/<body[^>]*>/, body => `${body}\n    <script id="report-data" type="application/json">${safeJson(r)}</script>`)
}

/** The same title, description, robots rule, breadcrumbs and structured data as render() above, for the new design. */
function seoFor(origin: string, r: PublicReport): CheckResultSeo {
  const name = niceName(r.name)
  const url = `${origin}/check/${r.number}`
  const place = placeForDistrict(r.outward)
  const trade = tradesForSic(r.sic)[0]
  const local = place && trade ? { name: `${trade.plural} in ${place.name}`, path: `/${trade.slug}/${place.slug}` } : place?.kind === 'town' ? { name: place.name, path: `/${place.slug}` } : null
  const crumbs = [
    { name: 'Home', item: `${origin}/` },
    { name: 'Check a business', item: `${origin}/check` },
    ...(local ? [{ name: local.name, item: `${origin}${local.path}` }] : []),
    { name, item: url },
  ]
  const town = r.sheet.office?.split(',')[0]?.trim()
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    legalName: r.name,
    identifier: { '@type': 'PropertyValue', propertyID: 'Companies House company number', value: r.number },
    ...(r.sheet.incorporated ? { foundingDate: r.sheet.incorporated } : {}),
    ...(town || r.outward ? { address: { '@type': 'PostalAddress', ...(town ? { addressLocality: town } : {}), ...(r.outward ? { postalCode: r.outward } : {}), addressCountry: 'GB' } } : {}),
    ...(r.officialUrl ? { sameAs: [r.officialUrl] } : {}),
    url,
  }
  const faq = isIndexed(r) ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: companyFaq(r, (r as { petition?: { published: string; url: string } }).petition ?? null).map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) } : null
  return {
    title: pageTitle(r),
    description: describe(r),
    robots: isIndexed(r) ? 'index, follow' : 'noindex, follow',
    ogTitle: `${name}: ${r.label}`,
    image: `${origin}/check/${r.number}/og`,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Check a builder', href: '/check' }, ...(local ? [{ label: local.name, href: local.path }] : []), { label: name }],
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })) }, organization, ...(faq ? [faq] : [])],
  }
}

/** New design, streamed: the outline at once, then the check (and its title) when Companies House answers. */
function streamNewPage(origin: string, number: string, reportPromise: ReturnType<typeof buildReport>) {
  const { start, end } = checkResultLoadingHead(number)
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(start))
      let tail: string
      try {
        const result = await reportPromise
        if (!result.ok) {
          const msg = result.reason === 'not-found' ? `No company ${number} on the register. Check the number on their invoice or website, or search by name. Sole traders aren’t on Companies House at all.` : 'We couldn’t reach Companies House just now. Please try again in a minute.'
          tail = `<section class="section"><div class="container grid"><div class="span-8 stack gap-2"><p>${escapeHtml(msg)}</p><p><a class="link" href="/check">Check a builder by name</a></p></div></div></section><script>document.querySelector('[data-result-loading] [role=status]').textContent=${safeJson(result.reason === 'not-found' ? 'Not found' : 'Not available right now')}</script>`
        } else {
          const r = await fullReport(number, result.report)
          const { body: html, scripts } = checkResultParts(r)
          const seo = seoFor(origin, r)
          tail = `<template id="result-ready">${html}</template><script>(()=>{const t=document.getElementById('result-ready'),l=document.querySelector('[data-result-loading]');l.replaceWith(t.content);t.remove();document.title=${safeJson(seo.title)};})()</script>${scripts}`
        }
      } catch {
        tail = '<p class="container">We couldn’t reach Companies House just now. Please try again in a minute.</p>'
      }
      controller.enqueue(encoder.encode(tail + end))
      controller.close()
    },
  })
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Accel-Buffering': 'no' } })
}

// The redesigned page replaces the old one at the swap (docs/homepage-redesign/LAUNCH.md): true on the launch branch.
// Until then, ?design=new shows it.
const NEW_DESIGN = true

const noIndex = (html: string) => setMeta(html, 'name', 'robots', 'noindex')

// Search engines and link-preview bots, which need the finished page in one go.
const CRAWLER = /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|telegram|twitter|linkedin|slack|discord|embedly|pinterest|skype|vkshare|redditbot|applebot|bingpreview|google-inspectiontool|lighthouse|headless|preview/i
// How long to wait for the record before sending the page ahead of it.
const FAST_MS = 250

/** The page with its loading outline showing, ready for the report to arrive later in the same response. */
function loadingPage(html: string, origin: string, number: string) {
  const url = `${origin}/check/${number}`
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>Company ${escapeHtml(number)}: company check — Hobwell</title>`)
  out = withCanonical(out, url)
  out = setMeta(out, 'property', 'og:url', url)
  // Only people get this early version (crawlers always wait for the full page), so a crawler that slips
  // past CRAWLER must not index it before knowing whether the company is curated.
  out = setMeta(out, 'name', 'robots', 'noindex, follow')
  out = out
    .replace('<div id="search-view">', '<div id="search-view" hidden="">')
    .replace('<div id="report-view" hidden="">', '<div id="report-view">')
  return out.replace(/<body[^>]*>/, body => `${body}\n    <script>window.__hobwellReportStreaming=${safeJson(number)}</script>`)
}

function streamPage(html: string, origin: string, number: string, reportPromise: ReturnType<typeof buildReport>) {
  const page = loadingPage(html, origin, number)
  const split = page.lastIndexOf('</body>')
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(page.slice(0, split)))
      let payload: unknown
      try {
        const result = await reportPromise
        payload = result.ok ? await fullReport(number, result.report) : { error: result.reason, number }
      } catch {
        payload = { error: 'failed', number }
      }
      controller.enqueue(encoder.encode(`<script>window.__hobwellReport=${safeJson(payload)};dispatchEvent(new Event('hobwell:report'))</script>\n${page.slice(split)}`))
      controller.close()
    },
  })
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Accel-Buffering': 'no' } })
}

export async function GET(req: Request, { params }: { params: Promise<{ number: string }> }) {
  const html = await loadTemplate()
  const headers = { 'Content-Type': 'text/html; charset=utf-8' }
  // Next.js has already decoded the segment; decoding again would throw on inputs like "%".
  const raw = (await params).number.slice(0, 20)
  const number = normaliseNumber(raw)

  // Invalid numbers and unknown companies still get the page (it explains the problem), but as a 404 that isn't indexed.
  // On the new design these use its own error pages, not the old template (found in testing, 1 Jan 2027).
  if (!number) return new Response(NEW_DESIGN ? notFoundPage(raw) : noIndex(html), { status: 404, headers: { ...headers, 'Cache-Control': 'public, max-age=300' } })
  if (number !== raw) return Response.redirect(new URL(`/check/${number}`, siteOrigin(req)), 308)

  if (await pageLimited(req, 'page', 120)) return new Response(NEW_DESIGN ? busyPage(number) : noIndex(html), { status: 429, headers: { ...headers, 'Cache-Control': 'no-store', 'Retry-After': '600' } })

  const reportPromise = buildReport(number)

  // The redesigned page (lib/pages/check-result.ts): same data, same search settings, same streaming as the old one.
  if (NEW_DESIGN || new URL(req.url).searchParams.get('design') === 'new') {
    const origin = siteOrigin(req)
    if (!CRAWLER.test(req.headers.get('user-agent') ?? '')) {
      const quick = await Promise.race([reportPromise, new Promise<null>(resolve => setTimeout(() => resolve(null), FAST_MS))])
      if (quick === null) return streamNewPage(origin, number, reportPromise)
    }
    const result = await reportPromise
    if (!result.ok) {
      const page = result.reason === 'not-found' ? notFoundPage(number) : unavailablePage(number)
      return new Response(page, { status: result.reason === 'not-found' ? 404 : 503, headers: { ...headers, 'Cache-Control': result.reason === 'not-found' ? 'public, max-age=300' : 'no-store' } })
    }
    const report = await fullReport(number, result.report)
    return new Response(checkResultPage(report, seoFor(origin, report)), {
      status: 200,
      headers: { ...headers, 'Cache-Control': 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400', ...(isIndexed(report) ? {} : { 'X-Robots-Tag': 'noindex, follow' }) },
    })
  }

  // People get the page straight away if Companies House is slow; the report follows in the same response.
  // Search engines and link previews always wait, so titles and share cards are complete.
  if (!CRAWLER.test(req.headers.get('user-agent') ?? '')) {
    const quick = await Promise.race([reportPromise, new Promise<null>(resolve => setTimeout(() => resolve(null), FAST_MS))])
    if (quick === null) return streamPage(html, siteOrigin(req), number, reportPromise)
  }

  const result = await reportPromise
  if (!result.ok) {
    const status = result.reason === 'not-found' ? 404 : 503
    return new Response(noIndex(html), { status, headers: { ...headers, 'Cache-Control': status === 404 ? 'public, max-age=300' : 'no-store' } })
  }

  const report = await fullReport(number, result.report)
  const page = render(html, siteOrigin(req), report)
  return new Response(page, {
    status: 200,
    headers: {
      ...headers,
      'Cache-Control': 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400',
      ...(isIndexed(report) ? {} : { 'X-Robots-Tag': 'noindex, follow' }),
    },
  })
}
