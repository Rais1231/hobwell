import { escapeHtml } from '@/lib/page-template'

// The one page shell for every page built on the new design (chapter 28, Y-001 to Y-006): same head, header, footer,
// type, colours and components as the homepage (public/hobwell/index.html), so pages only supply their content.

export type ShellPage = {
  title: string
  description: string
  /** Path on hobwell.co.uk, used for the canonical and share URL. */
  path: string
  body: string
  /** Drafts stay out of search until they replace the live page. */
  noindex?: boolean
  jsonLd?: unknown[]
  /** Breadcrumbs for pages more than one level deep (Y-005). The last item is the current page. */
  crumbs?: { label: string; href?: string }[]
  /** Extra scripts at the end of the body, already as HTML. */
  scripts?: string
  /** Share image, absolute URL. */
  image?: string
  /** An explicit robots rule (for example "noindex, follow"), for pages whose indexing depends on their content. */
  robots?: string
  /** Share card title and type when they differ from the page's (company checks: "<Name>: <verdict>", article). */
  ogTitle?: string
  ogType?: string
  imageAlt?: string
}

const ORIGIN = 'https://hobwell.co.uk'
const safeLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

export function shellHead(p: ShellPage) {
  const url = ORIGIN + p.path
  const image = p.image ?? `${ORIGIN}/hobwell/img/share/home-new.jpg`
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${p.robots ? `<meta name="robots" content="${escapeHtml(p.robots)}">` : p.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <title>${escapeHtml(p.title)}</title>
  <meta name="description" content="${escapeHtml(p.description)}">
  <link rel="canonical" href="${escapeHtml(url)}">
  <meta name="theme-color" content="#121A26">
  <link rel="icon" href="/favicon.ico?v=4" sizes="48x48">
  <link rel="icon" href="/hobwell/favicon.svg?v=4" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/hobwell/apple-touch-icon.png?v=4">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta property="og:type" content="${escapeHtml(p.ogType ?? 'website')}">
  <meta property="og:url" content="${escapeHtml(url)}">
  <meta property="og:site_name" content="Hobwell">
  <meta property="og:locale" content="en_GB">
  <meta property="og:title" content="${escapeHtml(p.ogTitle ?? p.title)}">
  <meta property="og:description" content="${escapeHtml(p.description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  ${p.imageAlt ? `<meta property="og:image:alt" content="${escapeHtml(p.imageAlt)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  ${p.ogTitle ? `<meta name="twitter:title" content="${escapeHtml(p.ogTitle)}">` : ''}
  ${(p.jsonLd ?? []).map(ld => `<script type="application/ld+json">${safeLd(ld)}</script>`).join('\n  ')}
  <link rel="preload" href="/hobwell/vendor/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/hobwell/home-new.css?v=step6-17">
  <link rel="stylesheet" href="/hobwell/site.css?v=105">
  <script src="/hobwell/vendor/botid.js?v=2ebd9681" defer></script>
  <script>(function(){var h=location.hostname;if(!/(^|\\.)hobwell\\.co\\.uk$|\\.vercel\\.app$/.test(h))return;window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.si=window.si||function(){(window.siq=window.siq||[]).push(arguments)};["/_vercel/insights/script.js","/_vercel/speed-insights/script.js"].forEach(function(src){var s=document.createElement("script");s.defer=true;s.src=src;document.head.appendChild(s)})})();</script>
  <script src="/hobwell/site-core.js" defer></script>
  <script src="/hobwell/journey.js" defer></script>
  <script src="/hobwell/site.js?v=3" defer></script>
  <script src="/hobwell/keep-together.js?v=3" defer></script>
</head>`
}

export const SITE_HEADER = `<a class="skip" href="#main">Skip to main content</a>
  <header class="header">
    <div class="container">
      <a class="logo" href="/" aria-label="Hobwell, home"><img src="/hobwell/favicon.svg?v=4" width="28" height="28" alt="" class="logo-mark">hobwell</a>
      <nav id="site-nav" class="nav" aria-label="Main">
        <a class="nav-check" href="/check">Check a builder</a>
        <a href="/tools/quote-analyser">Check a quote</a>
        <a href="/brief">Get checked quotes</a>
        <!-- Free tools in the header and phone menu, not only the footer (HF-028; HF-016, HF-017: 5 items, homeowner
             tasks first). runs/2027-01-02-free-tools-nav.md -->
        <a href="/tools">Free tools</a>
        <a href="/business">For trades</a>
        <a href="/sign-in">Sign in</a>
      </nav>
      <div class="header-actions">
        <a class="btn btn-secondary btn-sm" href="/check">Check a builder</a>
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      </div>
    </div>
  </header>`

export const SITE_FOOTER = `<footer class="section section--short tint foot" aria-label="Footer">
    <div class="container grid">
      <nav class="span-3" aria-labelledby="f1"><h2 id="f1">Homeowners</h2><ul><li><a href="/check">Check a builder</a></li><li><a href="/tools/quote-analyser">Check a quote</a></li><li><a href="/brief">Get checked quotes</a></li><li><a href="/guides">Guides</a></li></ul></nav>
      <nav class="span-3" aria-labelledby="f2"><h2 id="f2">Free tools</h2><ul><li><a href="/tools/building-regs">Building rules</a></li><li><a href="/cost">Typical prices</a></li><li><a href="/check/companies">Local companies A to Z</a></li><li><a href="/tools">All tools</a></li></ul></nav>
      <nav class="span-3" aria-labelledby="f3"><h2 id="f3">For trades</h2><ul><li><a href="/business">Join for free</a></li><li><a href="/jobs-waiting">Jobs waiting</a></li><li><a href="/business#fees">Fees</a></li><li><a href="/sign-in">Sign in</a></li></ul></nav>
      <nav class="span-3" aria-labelledby="f4"><h2 id="f4">Company</h2><ul><li><a href="/about">About</a></li><li><a href="/rules">How Hobwell works</a></li><li><a href="/open">In the open</a></li><li><a href="/research">Research</a></li></ul></nav>
      <nav class="span-3" aria-labelledby="f5"><h2 id="f5">Help and legal</h2><ul><li><a href="/help">Help</a></li><li><a href="/contact">Contact</a></li><li><a href="/privacy">Privacy and cookies</a></li><li><button type="button" class="foot-button" data-cookie-settings>Cookie settings</button></li><li><a href="/accessibility">Accessibility</a></li></ul></nav>
      <p class="legal">Hobwell is an independent company, not a government service. We read public records from Companies House, HMRC and Ofcom. Hobwell Ltd. Registered in England &amp; Wales, company no. <a href="/check/17643305">17643305</a>. Registered office: 84 Hughenden Road, High Wycombe, Buckinghamshire, HP13 5DU. Email <a href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a> or WhatsApp <a href="https://wa.me/447561453337">07561 453337</a>.</p>
    </div>
  </footer>`

function crumbsHtml(crumbs: NonNullable<ShellPage['crumbs']>) {
  const items = crumbs
    .map((c, i) => (i === crumbs.length - 1 || !c.href ? `<li aria-current="page">${escapeHtml(c.label)}</li>` : `<li><a class="link" href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a></li>`))
    .join('')
  return `<nav class="crumbs container" aria-label="Breadcrumb"><ol>${items}</ol></nav>`
}

/** A full page: head, header, optional breadcrumbs, the page's <main>, footer and scripts. */
export function shellPage(p: ShellPage) {
  return `${shellHead(p)}
<body>
  ${SITE_HEADER}
  ${p.crumbs?.length ? crumbsHtml(p.crumbs) : ''}
  <main id="main">
${p.body}
  </main>
  ${SITE_FOOTER}
  ${p.scripts ?? ''}
</body>
</html>`
}
