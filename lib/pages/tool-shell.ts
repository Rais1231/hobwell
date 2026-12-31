import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import { shareImage } from '@/lib/share-cards'

// The free tools on the new design (runs/2026-12-31-tool-pages.md). One wrapper for all of them: the shared shell,
// breadcrumbs (Home / Free tools / the tool), WebApplication markup, and "More free tools" listing only the tools the
// site map keeps (docs/homepage-redesign/SITE-MAP.md). The old wrapper (lib/pages/micro-tools.ts toolPage) stays
// for rollback and for the private agreement record pages.

const ORIGIN = 'https://hobwell.co.uk'

export const TOOLS: { slug: string; href: string; title: string; text: string }[] = [
  { slug: 'quote-analyser', href: '/tools/quote-analyser', title: 'Check a quote', text: 'See what’s missing or risky in a builder’s quote, and whether the price is fair.' },
  { slug: 'company-watch', href: '/tools/company-watch', title: 'Company alerts', text: 'An email if a company you’ve paid goes into insolvency, is being closed or changes its directors.' },
  { slug: 'building-regs', href: '/tools/building-regs', title: 'Building regulations checker', text: 'Whether a home job needs approval, a Gas Safe engineer or a registered electrician.' },
  { slug: 'listed-building-check', href: '/tools/listed-building-check', title: 'Planning restrictions checker', text: 'Listed building, conservation area, green belt, flood zone and protected trees for your postcode.' },
  { slug: 'builder-contract', href: '/tools/builder-contract', title: 'Home work agreement', text: 'The job, price and dates in plain English, confirmed by both of you.' },
  { slug: 'complaint-letter', href: '/tools/complaint-letter', title: 'Complaint letter', text: 'A firm letter about poor or unfinished work, an unfair bill or getting a deposit back.' },
  { slug: 'doorstep', href: '/doorstep', title: 'Report a doorstep caller', text: 'Warn your neighbours about pushy doorstep traders, anonymously.' },
]

function moreTools(current: string) {
  const items = TOOLS.filter(t => t.slug !== current)
    .map(t => `<li><a class="link" href="${t.href}">${escapeHtml(t.title)}</a><span class="row-note">${escapeHtml(t.text)}</span></li>`)
    .join('')
  return `
    <nav class="section section--quiet" aria-labelledby="more-tools">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="more-tools" class="h3">More free tools</h2>
          <ul class="link-list tool-list">${items}<li><a class="link" href="/tools">All free tools</a></li></ul>
        </div>
      </div>
    </nav>`
}

export type ToolMeta = { slug: string; name: string; title: string; description: string; robots?: string }

export function newToolPage(meta: ToolMeta, body: string, scripts = '') {
  const url = `${ORIGIN}/tools/${meta.slug}`
  return shellPage({
    title: meta.title,
    description: meta.description,
    path: `/tools/${meta.slug}`,
    robots: meta.robots,
    image: shareImage(ORIGIN, 'page', meta.slug),
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Free tools', href: '/tools' }, { label: meta.name }],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${ORIGIN}/tools` },
          { '@type': 'ListItem', position: 3, name: meta.name, item: url },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: meta.name,
        description: meta.description,
        url,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
        publisher: { '@type': 'Organization', name: 'Hobwell', url: ORIGIN },
      },
    ],
    body: body + moreTools(meta.slug),
    scripts,
  })
}

/** The dark title band every tool opens with: what it is, what you get, how long it takes (Y-018). */
export function toolHero(label: string, title: string, lead: string) {
  return `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <p class="label">${escapeHtml(label)}</p>
          <h1 id="page-title" class="h1 h1--result">${escapeHtml(title)}</h1>
          <p class="lead">${lead}</p>
        </div>
      </div>
    </section>`
}
