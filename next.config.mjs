// Town landing pages (lib/towns.ts TOWNS). Each one's routes read the shared town.html template at runtime.
const TOWN_SLUGS = ['high-wycombe', 'marlow', 'beaconsfield', 'amersham', 'maidenhead', 'reading', 'slough', 'oxford', 'aylesbury']
// Trades with /<trade> and /<trade>/<location> pages (lib/towns.ts TOWN_TRADES).
const TRADE_SLUGS = ['plumbers', 'heating-engineers', 'electricians', 'handymen', 'gardeners']

// Town trade pages used to live at /<town>/<trade>. They moved to /<trade>/<town> so every place (towns, counties,
// cities) shares one structure; the old addresses redirect permanently so links carry over.
const townTradeRedirects = TOWN_SLUGS.flatMap(slug => [
  { source: `/${slug}/:trade(${TRADE_SLUGS.join('|')})`, destination: `/:trade/${slug}`, permanent: true },
  { source: `/${slug}/:rest+`, destination: `/${slug}`, permanent: false },
])

// Pages from the previous hobwell.co.uk site, sent permanently to their closest page here so links
// and search rankings carry over. More specific entries come first.
const previousSiteRedirects = [
  // The old site's /plumbers/<area>, /electricians/<area> and /heating-engineers/<area> pages are real pages again
  // (/<trade>/<location>), so only trades Hobwell has no pages for still go to the homepage.
  ...['carpenters'].map(trade => ({ source: `/${trade}/:area*`, destination: '/', permanent: true })),
  { source: '/services/:slug*', destination: '/', permanent: true },
  { source: '/post', destination: '/brief', permanent: true },
  { source: '/guides/top-up-boiler-pressure', destination: '/guides/boiler-pressure', permanent: true },
  // A short, memorable address for a scope lock / work record to paste into a Facebook or WhatsApp chat. Temporary,
  // so it can point somewhere better later.
  { source: '/deal/new', destination: '/lock/new', permanent: false },
  // The old site's /cost/<job> pages are real pages again (app/cost); unknown jobs go to the /cost index from the route.
  { source: '/tools/fair-quote', destination: '/tools#tool-quote', permanent: true },
  { source: '/tools/home-card', destination: '/tools#tool-home-card', permanent: true },
  { source: '/tools/home-health', destination: '/tools#tool-health', permanent: true },
  { source: '/tools/home-costs', destination: '/tools#tool-costs', permanent: true },
  { source: '/tools/my-year', destination: '/tools#tool-year', permanent: true },
  { source: '/tools/your-rights', destination: '/tools#tool-rights', permanent: true },
  { source: '/tools/late-payment', destination: '/tools/late-payment-interest', permanent: true },
  { source: '/tools/:slug(trade-desk|deadlines|sole-trader-or-limited)', destination: '/business', permanent: true },
  // Old tool addresses go to /tools; the standalone micro-tools have their own pages.
  { source: '/tools/:slug((?!builder-contract$|cis-vat-calculator$|company-watch$|building-regs$|listed-building-check$|home-grants$|late-payment-interest$|mtd-check$|landlord-compliance$|quote-analyser$|complaint-letter$|quote-widget$).+)', destination: '/tools', permanent: true },
  { source: '/your-home', destination: '/tools', permanent: true },
  // /guides/<slug> are CMS guides now (unknown slugs go to /guides from the route); deeper old-site paths redirect here.
  { source: '/guides/:section/:rest+', destination: '/guides', permanent: true },
  { source: '/notes/:slug*', destination: '/guides', permanent: true },
  { source: '/why-hobwell', destination: '/about', permanent: true },
  { source: '/standard', destination: '/about', permanent: true },
  { source: '/pros', destination: '/business', permanent: true },
  { source: '/prices', destination: '/business#fees', permanent: true },
  { source: '/terms', destination: '/privacy', permanent: true },
  { source: '/cookies', destination: '/privacy', permanent: true },
  { source: '/corrections', destination: '/contact', permanent: true },
]

// Fewer, focused pages (docs/homepage-redesign/SITE-MAP.md): Google's helpful-content guidance asks for one primary
// purpose, its spam policies treat near-identical pages as doorways and name "consolidating several pages into one"
// as a proper redirect, and the rulebook wants one address per job (G-037). Pages that did the same job as another
// go to that page; pages outside "check a builder before you pay" go to their nearest hub.
const focusRedirects = [
  // Only the bare page moves. A price check (job, price, company, example, or the WhatsApp link that carries the price
  // after #) still opens the old "Is this quote fair?" page until it is rebuilt into the quote checker: emails, the
  // WhatsApp bot, MCP, partner pages and the widget all link to it.
  {
    source: '/quote-check',
    missing: [
      { type: 'query', key: 'job' },
      { type: 'query', key: 'price' },
      { type: 'query', key: 'company' },
      { type: 'query', key: 'co' },
      { type: 'query', key: 'example' },
      { type: 'query', key: 'utm_medium', value: 'quote-check' },
    ],
    destination: '/tools/quote-analyser',
    permanent: true,
  },
  { source: '/quote-compare', destination: '/tools/quote-analyser', permanent: true },
  { source: '/:slug(join|no-lead-fees|subcontractors|checkatrade-alternative|bark-alternative|mybuilder-alternative)', destination: '/business', permanent: true },
  { source: '/tools/:slug(late-payment-interest|cis-vat-calculator|mtd-check)', destination: '/business', permanent: true },
  { source: '/tools/:slug(landlord-compliance|home-grants)', destination: '/tools', permanent: true },
  { source: '/survey-check', destination: '/tools', permanent: true },
  { source: '/how-we-check', destination: '/about', permanent: true },
  { source: '/:slug(accountants|web-developers|new)', destination: '/', permanent: true },
]

// The old guides, for the swap (LAUNCH.md): add ...swapRedirects to redirects() in the same change that makes the new
// guides live (lib/pages/guide-page.ts). Not before: until then these old pages are still the live ones.
const quoteChecker = '/tools/quote-analyser'
const reputable = '/guides/how-to-check-a-builder-is-reputable'
export const swapRedirects = [
  { source: '/guides/check-builder-bank-details-before-paying', destination: `${reputable}#s4`, permanent: true },
  { source: '/guides/:slug(check-gas-safe-engineer|check-electrician-registered)', destination: reputable, permanent: true },
  { source: '/guides/:slug(questions-before-accepting-a-quote|.*-cost)', destination: quoteChecker, permanent: true },
  { source: '/guides/:slug(paperwork-to-keep-for-home-work|bleed-a-radiator|find-and-turn-off-your-stopcock|fix-a-door-that-wont-latch|frozen-condensate-pipe|burst-pipe|hedge-cutting-nesting-season|boiler-pressure)', destination: '/guides', permanent: true },
]

// The swap (docs/homepage-redesign/LAUNCH.md): redesigned pages are served from their app/draft/* handlers at the real
// addresses. Rollback: revert this change and these addresses go back to the old /hobwell/*.html files, still in place.
// Not swapped yet: /privacy (open legal items), town and trade-in-town pages (their indexing rules are not on the new
// template yet), and the pages still in the old design.
const NEW_GUIDES = 'how-to-check-a-builder-is-reputable|what-insurance-should-a-builder-have|signs-of-a-cowboy-builder|how-to-get-money-back-from-a-builder'

/** @type {import('next').NextConfig} */
const pages = [
  { source: '/', destination: '/hobwell/index.html' },
  { source: '/brief', destination: '/hobwell/brief.html' },
  { source: '/help', destination: '/draft/help' },
  { source: '/privacy', destination: '/hobwell/privacy.html' },
  { source: '/accessibility', destination: '/draft/accessibility' },
  { source: '/experiences', destination: '/hobwell/experiences.html' },
  { source: '/about', destination: '/draft/about' },
  { source: '/rules', destination: '/hobwell/rules.html' },
  { source: '/sign-in', destination: '/draft/sign-in' },
  { source: '/sign-up', destination: '/draft/sign-up' },
  { source: '/account', destination: '/draft/account' },
  { source: '/trade', destination: '/hobwell/trade.html' },
  { source: '/jobs', destination: '/hobwell/jobs.html' },
  { source: '/admin', destination: '/hobwell/admin.html' },
  { source: '/forgot-password', destination: '/draft/forgot-password' },
  { source: '/reset-password', destination: '/draft/reset-password' },
  { source: '/check', destination: '/draft/check' },
  { source: '/doorstep', destination: '/draft/doorstep' },
  // Swapped 31 Dec, with the paid support forms (Stripe checkout, ?paid= and ?cancelled= returns) and the ?claim=,
  // ?invite= and ?quoted= arrivals carried over (runs/2026-12-31-trades-rebuild.md).
  { source: '/business', destination: '/draft/business' },
  { source: '/tools', destination: '/draft/tools' },
  { source: '/tools/quote-analyser', destination: '/draft/quote' },
  { source: '/guides', destination: '/draft/guides' },
  { source: `/guides/:slug(${NEW_GUIDES})`, destination: '/draft/guides/:slug' },
  { source: '/contact', destination: '/draft/contact' },
  { source: '/open', destination: '/hobwell/open.html' },
]

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Reading forwarded PDF quotes on the server (lib/quote-inbox.ts): pdf.js loads its worker file next to itself,
  // which only works when it isn't bundled.
  serverExternalPackages: ['pdfjs-dist'],
  images: {
    unoptimized: true,
  },
  // The server-built company page reads this template at request time.
  outputFileTracingIncludes: {
    // Company pages also link matching guides and common jobs (lib/check/company-context.ts).
    '/check/[number]': ['./public/hobwell/check.html', './public/hobwell/quote-jobs.js', './public/hobwell/standard-briefs.js', './.v0-cms/**/*.md'],
    '/r/[id]': ['./public/hobwell/record.html'],
    ...Object.fromEntries(TOWN_SLUGS.map(slug => [`/${slug}`, ['./public/hobwell/town.html']])),
    // Trade pages also show common jobs (lib/standard-briefs.ts), priced from the quote checker's list.
    ...Object.fromEntries(TRADE_SLUGS.flatMap(slug => [[`/${slug}`, ['./public/hobwell/town.html', './public/hobwell/standard-briefs.js', './public/hobwell/quote-jobs.js']], [`/${slug}/[location]`, ['./public/hobwell/town.html', './public/hobwell/standard-briefs.js', './public/hobwell/quote-jobs.js']]])),
    // What's new reads its entries from the CMS at request time.
    '/new': ['./public/hobwell/town.html', './.v0-cms/**/*.md'],
    '/guides': ['./public/hobwell/guides.html', './.v0-cms/**/*.md'],
    '/guides/[slug]': ['./public/hobwell/town.html', './.v0-cms/**/*.md'],
    '/sitemap.xml': ['./.v0-cms/**/*.md'],
    '/llms.txt': ['./.v0-cms/**/*.md'],
    '/share/[...key]': ['./.v0-cms/**/*.md'],
    '/no-lead-fees': ['./public/hobwell/town.html'],
    '/accountants': ['./public/hobwell/town.html', './public/hobwell/standard-briefs.js', './public/hobwell/quote-jobs.js'],
    '/web-developers': ['./public/hobwell/town.html', './public/hobwell/standard-briefs.js', './public/hobwell/quote-jobs.js'],
    '/q/[id]': ['./public/hobwell/town.html'],
    '/i/[id]': ['./public/hobwell/town.html'],
    '/slot/[token]': ['./public/hobwell/town.html'],
    '/lock/[id]': ['./public/hobwell/town.html'],
    '/tools/cis-vat-calculator': ['./public/hobwell/town.html'],
    '/tools/building-regs': ['./public/hobwell/town.html'],
    '/tools/listed-building-check': ['./public/hobwell/town.html'],
    '/tools/late-payment-interest': ['./public/hobwell/town.html'],
    '/tools/mtd-check': ['./public/hobwell/town.html'],
    '/api/open/v1/prices': ['./public/hobwell/quote-jobs.js'],
    '/tools/landlord-compliance': ['./public/hobwell/town.html'],
    '/tools/quote-analyser': ['./public/hobwell/town.html'],
    '/tools/complaint-letter': ['./public/hobwell/town.html'],
    '/tools/quote-widget': ['./public/hobwell/town.html'],
    '/embed/quote-check': ['./public/hobwell/quote-jobs.js'],
    '/research': ['./public/hobwell/town.html'],
    '/check/companies': ['./public/hobwell/town.html'],
    '/research/trade-closures': ['./public/hobwell/town.html'],
    '/research/home-repair-prices': ['./public/hobwell/town.html'],
    '/research/new-company-survival': ['./public/hobwell/town.html'],
    '/tools/company-watch': ['./public/hobwell/town.html'],
    '/tools/builder-contract': ['./public/hobwell/town.html'],
    '/join': ['./public/hobwell/town.html'],
    '/a/[id]': ['./public/hobwell/town.html'],
    '/quote-check': ['./public/hobwell/town.html', './public/hobwell/quote-jobs.js'],
    '/quote-check/og': ['./public/hobwell/quote-jobs.js'],
    '/n/[token]': ['./public/hobwell/town.html'],
    '/jobs-waiting': ['./public/hobwell/town.html'],
  },
  async rewrites() {
    return { beforeFiles: pages }
  },
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/hobwell/home-new.html', destination: '/', permanent: true },
      { source: '/brief.html', destination: '/brief', permanent: true },
      { source: '/guides.html', destination: '/guides', permanent: true },
      { source: '/help.html', destination: '/help', permanent: true },
      { source: '/privacy.html', destination: '/privacy', permanent: true },
      { source: '/experiences.html', destination: '/experiences', permanent: true },
      { source: '/business.html', destination: '/business', permanent: true },
      { source: '/tools.html', destination: '/tools', permanent: true },
      { source: '/contact.html', destination: '/contact', permanent: true },
      { source: '/open.html', destination: '/open', permanent: true },
      ...focusRedirects,
      ...swapRedirects,
      // The drafts' own addresses go to the real ones, so each page has one address.
      { source: '/draft/:page(help|accessibility|about|sign-in|sign-up|account|forgot-password|reset-password|check|doorstep|tools|guides|contact)', destination: '/:page', permanent: true },
      { source: `/draft/guides/:slug(${NEW_GUIDES})`, destination: '/guides/:slug', permanent: true },
      { source: '/draft/quote', destination: '/tools/quote-analyser', permanent: true },
      ...previousSiteRedirects,
      ...townTradeRedirects,
    ]
  },
  async headers() {
    // Enforced after a clean report-only run on the live pages. Scripts, fonts and data calls come only from
    // this site (analytics included); Stripe is reached by redirect, so it needs no entry. Inline scripts stay
    // allowed because every page uses them.
    const csp = frameAncestors =>
      [
        "default-src 'self'",
        // connect.facebook.net and facebook.com are the Meta Pixel, which only loads after cookie consent (site-nav.js).
        // 'wasm-unsafe-eval' lets the quote checker's photo reader (Tesseract) compile WebAssembly. It doesn't
        // allow JavaScript eval.
        "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://va.vercel-scripts.com https://connect.facebook.net",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "connect-src 'self' https://api.iconify.design https://api.simplesvg.com https://api.unisvg.com https://vitals.vercel-insights.com https://www.facebook.com https://connect.facebook.net",
        `frame-ancestors ${frameAncestors}`,
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ].join('; ')
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          // The site only uses the clipboard; everything else is switched off.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
        ],
      },
      {
        // Accounts and forms live here, so other sites may not frame the pages (clickjacking). Everything except
        // /embed/…, the partner widgets, which have no accounts, personal data or state-changing forms.
        source: '/:path((?!embed(?:/|$)).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: csp("'self'") },
        ],
      },
      { source: '/embed/:path*', headers: [{ key: 'Content-Security-Policy', value: csp('*') }] },
      // The cost pages stay for people (the quote checker links to them) but out of search until their ranges come
      // from real prices with a source (SITE-MAP.md; never publish unsourced numbers).
      { source: '/cost/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
      { source: '/cost', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
      // The installable app: phones must always re-check these, or an old service worker could linger.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Content-Type', value: 'text/javascript; charset=utf-8' }] },
      { source: '/manifest.webmanifest', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Content-Type', value: 'application/manifest+json' }] },
      // Without these, every page change made the browser re-ask for each style, script, font and photo before it
      // could draw the page. Photos are kept a day and refreshed in the background.
      { source: '/hobwell/:dir(img|icons)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/hobwell/vendor/fonts/:file', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      // Styles and scripts are linked with a fingerprint of their contents (scripts/stamp-hobwell-assets.mjs), so a
      // changed file always has a new address and the old one can be kept for good. Keep this rule last so it wins.
      { source: '/hobwell/:path*', has: [{ type: 'query', key: 'v' }], headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
}

export default nextConfig
