import 'server-only'
import { CREDENTIALS } from '@/lib/credentials'
import { NATIONAL_SERVICES, type NationalService } from '@/lib/national-services'
import { openTrades, openTradesIn, type OpenTrade } from '@/lib/open-standard'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { unmatchedDemand, type Demand } from '@/lib/recruitment'
import { TOWN_TRADES, TOWNS, pricesFor, townBySlug, type Town, type TownTrade } from '@/lib/towns'

// /<town> and /<town>/<trade> (High Wycombe, Marlow, Reading...): local landing pages for search, built from real
// Hobwell data. Plus /accountants and /web-developers, the UK-wide pages for professional services.
// Businesses only appear if they opted in to the open directory with ID and insurance checked.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const districtCodes = (town: Town) => town.districts.map(d => d.code)
/** "a plumber", "an electrician". */
const withArticle = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`

// The pages are mostly guidance, so if the listings can't be read they still render, just without businesses.
const listedOrNone = (listed: Promise<OpenTrade[]>) =>
  listed.catch(error => {
    console.error('[town] listings unavailable', error instanceof Error ? error.message : '')
    return [] as OpenTrade[]
  })

function breadcrumbs(items: { name: string; href?: string }[]) {
  const parts = items.map((item, i) =>
    i === items.length - 1
      ? `<li aria-current="page" class="text-[#263E34]">${escapeHtml(item.name)}</li>`
      : `<li><a href="${item.href}" class="transition hover:text-[#244B3D]">${escapeHtml(item.name)}</a></li><li aria-hidden="true">›</li>`,
  )
  return `<nav aria-label="Breadcrumb" class="py-5 text-sm text-[#5E6A5B]"><ol class="flex flex-wrap items-center gap-2">${parts.join('')}</ol></nav>`
}

const breadcrumbLd = (origin: string, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${origin}${item.path}` })),
})

type BriefFor = { singular: string; briefTrade: string; example: string; range: [number, number] | null }

/** Where a page's brief comes from: the postcode shown as an example and the place name the brief page shows. */
const townPlace = (town: Town) => ({ postcode: (town.districts[1] ?? town.districts[0])?.code ?? 'HP13', area: town.name })

const tradeBrief = (trade: TownTrade): BriefFor => {
  const prices = pricesFor(trade.group)
  return { singular: trade.singular, briefTrade: trade.briefTrade, example: trade.example, range: [Math.min(...prices.map(p => p.low)), Math.max(...prices.map(p => p.high))] }
}

// Service + areaServed markup, so search engines know which trades Hobwell arranges in which towns and postcode
// districts. Hobwell is the provider of the matching service; the work itself is done by the businesses quoting.
const hobwellOrg = (origin: string) => ({ '@type': 'Organization', name: 'Hobwell', url: origin, logo: `${origin}/icon.svg` })

const townArea = (town: Town) => [
  { '@type': 'City', name: town.name, containedInPlace: { '@type': 'AdministrativeArea', name: town.county } },
  ...town.districts.map(d => ({ '@type': 'Place', name: `${d.code}: ${d.places}`, address: { '@type': 'PostalAddress', postalCode: d.code, addressCountry: 'GB' } })),
]

const townServiceLd = (origin: string, town: Town, trade: TownTrade, path: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: `${trade.plural} in ${town.name}`,
  serviceType: trade.service,
  description: `${trade.intro} Up to three quotes from checked local ${trade.plural.toLowerCase()}, free to post.`,
  url: `${origin}${path}`,
  provider: hobwellOrg(origin),
  areaServed: townArea(town),
  audience: { '@type': 'Audience', audienceType: 'Homeowners and tenants' },
})

const townHubLd = (origin: string, town: Town, path: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: `Checked tradespeople in ${town.name}`,
  serviceType: 'Home improvement and repair',
  url: `${origin}${path}`,
  provider: hobwellOrg(origin),
  areaServed: townArea(town),
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: `Trades in ${town.name}`,
    itemListElement: TOWN_TRADES.map(t => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${t.plural} in ${town.name}`, serviceType: t.service, url: `${origin}${path}/${t.slug}` } })),
  },
})

/** The quick brief form. It hands the job to the brief page the same way the homepage does. */
function briefForm(place: { postcode: string; area: string }, trade: BriefFor | null) {
  // Short enough to fit the box on every screen; the label gives screen readers the fuller wording.
  const placeholder = 'What needs doing?'
  const label = trade ? `What does your ${trade.singular} need to do?` : placeholder
  const config = { trade: trade?.briefTrade ?? '', range: trade?.range ?? null, example: trade?.example ?? '', area: place.area, hint: place.postcode }
  return `
          <form id="town-brief" novalidate class="mt-6 w-full max-w-lg rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] p-1.5 shadow-[0_12px_32px_-16px_rgba(35,62,50,0.24)] transition focus-within:border-[#929E73] focus-within:ring-4 focus-within:ring-[#DDE2D5]/60">
            <div class="flex items-center gap-2 pl-3">
              <label for="town-job" class="sr-only">${escapeHtml(label)}</label>
              <input id="town-job" type="text" maxlength="500" placeholder="${escapeHtml(placeholder)}" aria-describedby="town-error" autocomplete="off" class="w-0 min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#5E6A5B]">
              <span class="h-7 w-px shrink-0 bg-[#E2E8D4]" aria-hidden="true"></span>
              <label for="town-postcode" class="sr-only">Postcode</label>
              <input id="town-postcode" type="text" maxlength="8" autocomplete="postal-code" placeholder="${escapeHtml(place.postcode)}" aria-describedby="town-error" class="w-16 shrink-0 bg-transparent py-2 text-sm uppercase outline-none placeholder:normal-case placeholder:text-[#5E6A5B] sm:w-20">
              <button type="submit" aria-label="Post a job for free" class="flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1B3B30] px-3.5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">
                <span class="hidden sm:inline">Post a job for free</span>${icon('arrow-right', 18)}
              </button>
            </div>
          </form>
          <p id="town-error" role="alert" class="mt-3 hidden max-w-md rounded-xl bg-[#FAF0DF] px-4 py-3 text-sm text-[#7A5A2B]"></p>
          ${trade ? `<p class="mt-3 text-xs text-[#5E6A5B]">Not sure what to write? <button type="button" id="town-example" class="border-b border-[#929E73] hover:text-[#244B3D]">Use an example</button></p>` : `<p class="mt-3 text-xs text-[#5E6A5B]">Your brief opens on the next page. Nothing is posted or booked.</p>`}
          <script>
            (() => {
              const config = ${safeJson(config)};
              const form = document.getElementById('town-brief');
              const job = document.getElementById('town-job');
              const postcode = document.getElementById('town-postcode');
              const error = document.getElementById('town-error');
              const pattern = /^[A-Z]{1,2}\\d[A-Z\\d]?(?:\\s?\\d[A-Z]{2})?$/;
              const show = (message, field) => { error.textContent = message; error.classList.remove('hidden'); field.setAttribute('aria-invalid', 'true'); field.focus(); };
              [job, postcode].forEach(field => field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); error.classList.add('hidden'); }));
              const example = document.getElementById('town-example');
              if (example) example.addEventListener('click', () => { job.value = config.example; (postcode.value.trim() ? job : postcode).focus(); });
              form.addEventListener('submit', event => {
                event.preventDefault();
                const text = job.value.trim();
                const code = postcode.value.trim().toUpperCase().replace(/\\s+/g, ' ');
                if (text.length < 10) return show('Tell us a little more about the job, at least 10 characters.', job);
                if (!pattern.test(code)) return show('Enter your postcode or the first part of it, for example ' + config.hint + '.', postcode);
                try {
                  sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: text, postcode: code, trade: config.trade || 'Not specified', range: config.range, area: config.area, createdAt: Date.now() }));
                  sessionStorage.removeItem('hobwell-brief-draft-v1');
                  sessionStorage.removeItem('hobwell-review-brief-v1');
                } catch {}
                location.href = '/brief';
              });
            })();
          </script>`
}

function businessCard(trade: OpenTrade, town: Town) {
  const local = trade.areas.filter(area => districtCodes(town).includes(area))
  const checks = trade.credentials.map(c => escapeHtml(c.label)).join(' · ')
  const track = trade.trackRecord.wentAhead ? `${trade.trackRecord.wentAhead} Hobwell ${trade.trackRecord.wentAhead === 1 ? 'job' : 'jobs'} went ahead in the last year` : 'New to Hobwell'
  return `
            <li>
              <a href="/r/${escapeHtml(trade.id)}" class="group flex h-full flex-col rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]">
                <span class="flex items-start justify-between gap-3">
                  <span class="text-base text-[#263E34]">${escapeHtml(trade.businessName)}</span>
                  ${icon('arrow-up-right', 16, 'text-[#929E73] transition group-hover:text-[#244B3D]')}
                </span>
                <span class="mt-1 text-sm text-[#5E6A5B]">${escapeHtml(trade.trade)} · ${escapeHtml(local.join(', '))}</span>
                <span class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#263E34]">${icon('badge-check', 16, 'mt-0.5 text-[#244B3D]')}${checks}</span>
                <span class="mt-auto pt-4 text-xs text-[#5E6A5B]">${escapeHtml(track)}${trade.available ? '' : ' · Paused new work'}</span>
              </a>
            </li>`
}

function stepsSection() {
  const steps = [
    ['Describe the job', 'In your own words, with your postcode. You get a reference number and a confirmation email.'],
    ['Up to three checked quotes', 'Your brief goes to up to three nearby professionals whose ID and insurance we’ve checked. Your name and number stay private.'],
    ['Choose, or don’t', 'Compare price, checks and track record side by side. Pay the professional directly. Hobwell never holds your money.'],
  ]
  return `
        <section aria-labelledby="steps-title" class="border-t border-[#DDE2D5] py-10">
          <h2 id="steps-title" class="text-xl font-normal tracking-tight">How it works</h2>
          <ol class="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
            ${steps.map(([title, text], i) => `<li class="border-t border-[#DDE2D5] pt-4"><span class="text-sm tabular-nums text-[#929E73]">${i + 1}</span><h3 class="mt-2 text-sm text-[#263E34]">${title}</h3><p class="mt-1.5 text-[15px] leading-relaxed text-[#5E6A5B]">${text}</p></li>`).join('')}
          </ol>
          <p class="mt-6 text-sm text-[#5E6A5B]">Free to post. The professional you choose pays Hobwell one fixed fee. <a href="/open" class="${link}">See exactly how matching works</a></p>
        </section>`
}

/** "Nearby areas": the same page in the closest other towns, so the town pages link to each other. */
function nearbyAreas(town: Town, trade: TownTrade | null) {
  const towns = town.nearby.map(slug => townBySlug(slug)).filter((t): t is Town => Boolean(t))
  if (!towns.length) return ''
  const items = towns
    .map(t => `<li><a href="/${t.slug}${trade ? `/${trade.slug}` : ''}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">${escapeHtml(trade ? `${trade.plural} in ${t.name}` : t.name)}</a></li>`)
    .join('')
  return `
      <nav aria-labelledby="nearby-title" class="border-t border-[#DDE2D5] py-8">
        <h2 id="nearby-title" class="flex items-center gap-2 text-sm text-[#5E6A5B]">${icon('map-pin', 15, 'text-[#929E73]')}Nearby areas</h2>
        <ul class="mt-3 flex flex-wrap gap-2">${items}</ul>
      </nav>`
}

function tradeJoinBox(town: Town, trade: TownTrade | null) {
  const who = trade ? trade.singular : 'tradesperson'
  return `
        <section class="mb-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#DDE2D5] bg-[#F0F3E9] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 class="text-lg font-normal tracking-tight">Are you ${escapeHtml(withArticle(who))} in ${escapeHtml(town.name)}?</h2>
            <p class="mt-1 text-sm text-[#5E6A5B]">No sign-up fee, no monthly fee. You only pay a fixed fee when a customer chooses your quote, refunded if they never reply.</p>
          </div>
          <div class="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <a href="/business" class="inline-flex items-center gap-2 rounded-xl bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Join Hobwell free${icon('arrow-right', 16)}</a>
            <a href="/jobs-waiting#alerts" class="text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Not ready? Get job alerts</a>
          </div>
        </section>`
}

/** A listed business on a UK-wide page: no single town, so it shows the first few districts it covers. */
function nationalCard(trade: OpenTrade) {
  const areas = trade.areas.slice(0, 4).join(', ') + (trade.areas.length > 4 ? ` +${trade.areas.length - 4}` : '')
  const checks = trade.credentials.map(c => escapeHtml(c.label)).join(' · ')
  const track = trade.trackRecord.wentAhead ? `${trade.trackRecord.wentAhead} Hobwell ${trade.trackRecord.wentAhead === 1 ? 'job' : 'jobs'} went ahead in the last year` : 'New to Hobwell'
  return `
            <li>
              <a href="/r/${escapeHtml(trade.id)}" class="group flex h-full flex-col rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]">
                <span class="flex items-start justify-between gap-3"><span class="text-base text-[#263E34]">${escapeHtml(trade.businessName)}</span>${icon('arrow-up-right', 16, 'text-[#929E73] transition group-hover:text-[#244B3D]')}</span>
                <span class="mt-1 text-sm text-[#5E6A5B]">Covers ${escapeHtml(areas)}</span>
                <span class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#263E34]">${icon('badge-check', 16, 'mt-0.5 text-[#244B3D]')}${checks}</span>
                <span class="mt-auto pt-4 text-xs text-[#5E6A5B]">${escapeHtml(track)}${trade.available ? '' : ' · Paused new work'}</span>
              </a>
            </li>`
}

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

/** /accountants and /web-developers: the town page layout, UK-wide, for small businesses and sole traders. */
export async function nationalServicePage(s: NationalService, origin: string) {
  const [template, listed] = await Promise.all([
    loadTemplate('town'),
    listedOrNone(openTrades().then(all => all.filter(t => t.services.includes(s.service)).sort((a, b) => b.trackRecord.wentAhead - a.trackRecord.wentAhead || a.businessName.localeCompare(b.businessName)).slice(0, 9))),
  ])
  const path = `/${s.slug}`
  const plural = s.plural.toLowerCase()
  const lows = s.prices.filter(p => !p.unit).map(p => p.low)
  const brief: BriefFor = { singular: s.singular, briefTrade: s.service, example: s.example, range: lows.length ? [Math.min(...lows), Math.max(...s.prices.filter(p => !p.unit).map(p => p.high))] : null }
  const priceRows = s.prices.map(p => `<tr class="border-b border-[#DDE2D5]"><td class="py-3 pr-4">${escapeHtml(p.job)}</td><td class="whitespace-nowrap py-3 text-right tabular-nums">${pounds(p.low)}–${pounds(p.high)}${p.unit ? ` <span class="text-sm text-[#5E6A5B]">${escapeHtml(p.unit)}</span>` : ''}</td></tr>`).join('')
  const checkItems = [CREDENTIALS.identity.label, CREDENTIALS.insurance.label, s.extraCheck]
    .map(label => `<li class="flex items-start gap-2.5 py-2">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(label)}</span></li>`)
    .join('')
  const listing = listed.length
    ? `<ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${listed.map(nationalCard).join('')}</ul>
       <p class="mt-4 text-sm text-[#5E6A5B]">Listed by how many Hobwell jobs went ahead, then by name. Nobody can pay to appear here, and your brief is matched by the same fixed rules whoever is listed.</p>`
    : `<p class="mt-4 max-w-2xl rounded-xl border border-dashed border-[#DDE2D5] p-5 text-[15px] leading-relaxed text-[#5E6A5B]">No ${escapeHtml(plural)} have published a Hobwell record yet. Your brief still goes to checked ${escapeHtml(plural)} who cover your postcode.</p>`
  const faqHtml = s.faqs.map(([q, a]) => `<details class="group border-t border-[#DDE2D5] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(a)}</p></details>`).join('')
  const other = NATIONAL_SERVICES.filter(o => o.slug !== s.slug).map(o => `<li><a href="/${o.slug}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">${escapeHtml(o.plural)}</a></li>`).join('')
  const towns = TOWNS.map(t => `<li><a href="/${t.slug}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">Trades in ${escapeHtml(t.name)}</a></li>`).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: s.plural }])}
      <section class="grid gap-10 border-b border-[#DDE2D5] pb-10 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Across the UK · for small businesses and sole traders</p>
          <h1 class="mt-4 max-w-xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(s.heading)}</h1>
          <p class="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(s.intro)} Describe what you need and Hobwell sends it to up to three checked ${escapeHtml(plural)} who cover your postcode. Compare blind quotes on price, checks and track record. No per-lead fees, for you or them.</p>
          ${briefForm({ postcode: 'SW1A', area: '' }, brief)}
        </div>
        <aside aria-labelledby="checks-title" class="rounded-xl border border-[#DDE2D5] bg-[#F0F3E9] p-5">
          <h2 id="checks-title" class="text-base font-normal tracking-tight">What we check first</h2>
          <ul class="mt-2">${checkItems}</ul>
          <p class="mt-3 text-sm leading-relaxed text-[#5E6A5B]">Checked against the official source before any brief is sent.</p>
        </aside>
      </section>

      <section aria-labelledby="prices-title" class="grid gap-8 py-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 id="prices-title" class="text-xl font-normal tracking-tight">Typical prices in 2026</h2>
          <p class="mt-3 max-w-md text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(s.pricesNote)}</p>
        </div>
        <table class="w-full text-left text-[15px]">
          <caption class="sr-only">Typical prices for ${escapeHtml(plural)}</caption>
          <thead><tr class="border-b border-[#DDE2D5] text-sm text-[#5E6A5B]"><th scope="col" class="py-3 font-normal">Work</th><th scope="col" class="py-3 text-right font-normal">Typical price</th></tr></thead>
          <tbody>${priceRows}</tbody>
        </table>
      </section>

      <section aria-labelledby="listed-title" class="border-t border-[#DDE2D5] py-10">
        <h2 id="listed-title" class="text-xl font-normal tracking-tight">${escapeHtml(s.plural)} with a public Hobwell record</h2>
        ${listing}
      </section>
      ${stepsSection()}

      <section aria-labelledby="faq-title" class="border-t border-[#DDE2D5] py-10">
        <h2 id="faq-title" class="text-xl font-normal tracking-tight">Questions</h2>
        <div class="mt-4 max-w-3xl border-b border-[#DDE2D5]">${faqHtml}</div>
      </section>

      <section class="mb-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#DDE2D5] bg-[#F0F3E9] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 class="text-lg font-normal tracking-tight">Are you ${escapeHtml(withArticle(s.singular))}?</h2>
          <p class="mt-1 text-sm text-[#5E6A5B]">No sign-up fee, no monthly fee, no per-lead fees. You only pay a fixed fee when a client chooses your quote, refunded if they never reply.</p>
        </div>
        <a href="/business" class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Join Hobwell free${icon('arrow-right', 16)}</a>
      </section>

      <nav aria-labelledby="more-title" class="border-t border-[#DDE2D5] py-8">
        <h2 id="more-title" class="text-sm text-[#5E6A5B]">More on Hobwell</h2>
        <ul class="mt-3 flex flex-wrap gap-2">${other}${towns}</ul>
      </nav>`

  return renderPage(
    template,
    {
      title: `${s.heading}: compare checked quotes — Hobwell`,
      description: `${s.intro} Compare up to three blind quotes from checked ${plural} across the UK. Free to post, no per-lead fees.`,
      url: `${origin}${path}`,
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: s.plural, path }]),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.heading,
          serviceType: s.service,
          description: s.intro,
          url: `${origin}${path}`,
          provider: hobwellOrg(origin),
          areaServed: { '@type': 'Country', name: 'United Kingdom' },
          audience: { '@type': 'BusinessAudience', audienceType: 'Small businesses and sole traders' },
        },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  )
}

export async function townHubPage(town: Town, origin: string) {
  const [template, listed] = await Promise.all([loadTemplate('town'), listedOrNone(openTradesIn(districtCodes(town)))])
  const path = `/${town.slug}`
  const cards = TOWN_TRADES.map(trade => {
    const prices = pricesFor(trade.group)
    const from = Math.min(...prices.map(p => p.low))
    const count = listed.filter(t => t.services.includes(trade.service)).length
    return `
            <li>
              <a href="${path}/${trade.slug}" class="group flex h-full flex-col rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]">
                <span class="flex items-center justify-between gap-3"><span class="text-base text-[#263E34]">${escapeHtml(trade.plural)}</span>${icon('arrow-right', 16, 'text-[#929E73] transition group-hover:translate-x-0.5 group-hover:text-[#244B3D]')}</span>
                <span class="mt-2 text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(trade.intro)}</span>
                <span class="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-[#5E6A5B]"><span>Typical jobs from £${from}</span><span>${count ? `${count} with a public record` : ''}</span></span>
              </a>
            </li>`
  }).join('')
  const districts = town.districts.map(d => `<li class="flex items-baseline gap-3 border-t border-[#DDE2D5] py-2.5"><span class="w-12 shrink-0 text-sm tabular-nums text-[#263E34]">${escapeHtml(d.code)}</span><span class="text-[15px] text-[#5E6A5B]">${escapeHtml(d.places)}</span></li>`).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: town.name }])}
      <section class="grid gap-10 border-b border-[#DDE2D5] pb-10 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>${escapeHtml(town.name)}, ${escapeHtml(town.county)}</p>
          <h1 class="mt-4 max-w-xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">Checked tradespeople in ${escapeHtml(town.name)}</h1>
          <p class="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">Describe the job and add your postcode. Hobwell sends it to up to three local professionals whose ID and insurance we’ve checked, and you compare their quotes. Free to post, nothing booked until you choose.</p>
          ${briefForm(townPlace(town), null)}
        </div>
        <aside aria-labelledby="areas-title">
          <h2 id="areas-title" class="text-sm text-[#5E6A5B]">Areas covered</h2>
          <ul class="mt-2">${districts}</ul>
        </aside>
      </section>

      <section aria-labelledby="trades-title" class="py-10">
        <h2 id="trades-title" class="text-xl font-normal tracking-tight">Find a professional by trade</h2>
        <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${cards}</ul>
      </section>
      ${stepsSection()}
      ${tradeJoinBox(town, null)}
      ${nearbyAreas(town, null)}`

  return renderPage(
    template,
    {
      title: `Checked tradespeople in ${town.name} — Hobwell`,
      description: `Find plumbers, electricians, heating engineers and more in ${town.name}. Up to three checked local quotes, typical prices, and no booking fees.`,
      url: `${origin}${path}`,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: town.name, path }]), townHubLd(origin, town, path)],
    },
    body,
  )
}

export async function townTradePage(town: Town, trade: TownTrade, origin: string) {
  const [template, listed, demand] = await Promise.all([
    loadTemplate('town'),
    listedOrNone(openTradesIn(districtCodes(town), trade.service)),
    unmatchedDemand().catch(() => [] as Demand[]),
  ])
  const waiting = demand.filter(d => d.service === trade.service && districtCodes(town).includes(d.outward)).reduce((sum, d) => sum + d.count, 0)
  const townPath = `/${town.slug}`
  const path = `${townPath}/${trade.slug}`
  const prices = pricesFor(trade.group)
  const priceRows = prices.map(p => `<tr class="border-b border-[#DDE2D5]"><td class="py-3 pr-4">${escapeHtml(p.job)}</td><td class="whitespace-nowrap py-3 text-right tabular-nums">£${p.low}–£${p.high}</td></tr>`).join('')
  const checks = [CREDENTIALS.identity.label, CREDENTIALS.insurance.label]
  const checkItems = [
    ...checks.map(label => `<li class="flex items-start gap-2.5 py-2">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(label)}</span></li>`),
    ...(trade.extraCheck ? [`<li class="flex items-start gap-2.5 py-2">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(trade.extraCheck)}</span></li>`] : []),
  ].join('')
  const others = TOWN_TRADES.filter(t => t.slug !== trade.slug).map(t => `<li><a href="${townPath}/${t.slug}" class="${link}">${escapeHtml(t.plural)} in ${escapeHtml(town.name)}</a></li>`).join('')
  const plural = trade.plural.toLowerCase()

  const listing = listed.length
    ? `<ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${listed.map(t => businessCard(t, town)).join('')}</ul>
       <p class="mt-4 text-sm text-[#5E6A5B]">Listed by how many Hobwell jobs went ahead, then by name. Nobody can pay to appear here, and your brief is matched by the same fixed rules whoever is listed.</p>`
    : `<p class="mt-4 max-w-2xl rounded-xl border border-dashed border-[#DDE2D5] p-5 text-[15px] leading-relaxed text-[#5E6A5B]">No ${escapeHtml(plural)} in ${escapeHtml(town.name)} have published a Hobwell record yet. Your brief still goes to checked ${escapeHtml(plural)} who cover your postcode.</p>`

  const faqs = [
    [`How much does ${withArticle(trade.singular)} cost in ${town.name}?`, `For common single-visit jobs, typical UK prices run from £${Math.min(...prices.map(p => p.low))} to £${Math.max(...prices.map(p => p.high))} with standard parts. Prices across ${town.county} and the South East are often a little higher, and evening, weekend or emergency visits usually cost more. Use the free quote checker to compare a price you’ve been given.`],
    [`How does Hobwell check ${plural}?`, `Every professional’s ID and public liability insurance are checked before they receive a brief.${trade.extraCheck ? ` We also check ${trade.extraCheck.charAt(0).toLowerCase()}${trade.extraCheck.slice(1)}` : ''} Checks that expire are removed from matching until they’re renewed.`],
    ['Does it cost anything to post a job?', 'No. Posting a brief is free and nothing is booked until you choose a quote. The professional you choose pays Hobwell one fixed fee, which is never added to your price.'],
  ]
  const faqHtml = faqs.map(([q, a]) => `<details class="group border-t border-[#DDE2D5] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(a)}</p></details>`).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: town.name, href: townPath }, { name: trade.plural }])}
      <section class="grid gap-10 border-b border-[#DDE2D5] pb-10 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div>
          <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>${escapeHtml(town.name)}, ${escapeHtml(town.county)}</p>
          <h1 class="mt-4 max-w-xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(trade.plural)} in ${escapeHtml(town.name)}</h1>
          <p class="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[#5E6A5B]">${escapeHtml(trade.intro)} Describe the job and Hobwell sends it to up to three checked local ${escapeHtml(plural)}, so you can compare quotes without handing out your number.</p>
          ${briefForm(townPlace(town), tradeBrief(trade))}
        </div>
        <aside aria-labelledby="checks-title" class="rounded-xl border border-[#DDE2D5] bg-[#F0F3E9] p-5">
          <h2 id="checks-title" class="text-base font-normal tracking-tight">What we check first</h2>
          <ul class="mt-2">${checkItems}</ul>
          <p class="mt-3 text-sm leading-relaxed text-[#5E6A5B]">Checked against the official source before any brief is sent.</p>
        </aside>
      </section>

      <section aria-labelledby="prices-title" class="grid gap-8 py-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 id="prices-title" class="text-xl font-normal tracking-tight">Typical prices</h2>
          <p class="mt-3 max-w-md text-[15px] leading-relaxed text-[#5E6A5B]">Typical UK prices for a single visit with standard parts. Prices in ${escapeHtml(town.county)} are often a little higher, and evening, weekend or emergency visits usually cost more.</p>
          <p class="mt-3 text-sm"><a href="/tools#tool-quote" class="${link}">Check a quote you’ve been given</a></p>
        </div>
        <table class="w-full text-left text-[15px]">
          <caption class="sr-only">Typical prices for ${escapeHtml(plural)}</caption>
          <thead><tr class="border-b border-[#DDE2D5] text-sm text-[#5E6A5B]"><th scope="col" class="py-3 font-normal">Job</th><th scope="col" class="py-3 text-right font-normal">Typical price</th></tr></thead>
          <tbody>${priceRows}</tbody>
        </table>
      </section>

      <section aria-labelledby="listed-title" class="border-t border-[#DDE2D5] py-10">
        <h2 id="listed-title" class="text-xl font-normal tracking-tight">${escapeHtml(trade.plural)} with a public Hobwell record</h2>
        ${listing}
        ${waiting ? `<p class="mt-4 flex items-start gap-2 text-[15px] leading-relaxed text-[#263E34]">${icon('bell', 16, 'mt-1 text-[#929E73]')}<span>${waiting} ${waiting === 1 ? 'homeowner' : 'homeowners'} in ${escapeHtml(town.name)} ${waiting === 1 ? 'is' : 'are'} waiting for ${escapeHtml(withArticle(trade.singular))} right now. <a href="/jobs-waiting" class="${link}">See jobs waiting</a></span></p>` : ''}
      </section>
      ${stepsSection()}

      <section aria-labelledby="faq-title" class="border-t border-[#DDE2D5] py-10">
        <h2 id="faq-title" class="text-xl font-normal tracking-tight">Questions</h2>
        <div class="mt-4 max-w-3xl border-b border-[#DDE2D5]">${faqHtml}</div>
      </section>

      <nav aria-labelledby="other-title" class="pb-10">
        <h2 id="other-title" class="text-sm text-[#5E6A5B]">Other trades in ${escapeHtml(town.name)}</h2>
        <ul class="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">${others}</ul>
      </nav>
      ${tradeJoinBox(town, trade)}
      ${nearbyAreas(town, trade)}`

  return renderPage(
    template,
    {
      title: `${trade.plural} in ${town.name}: checked local quotes — Hobwell`,
      description: `Find checked ${plural} in ${town.name}. ${trade.intro} Typical prices, what we check, and up to three local quotes with no booking fees.`,
      url: `${origin}${path}`,
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: town.name, path: townPath }, { name: trade.plural, path }]),
        townServiceLd(origin, town, trade, path),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  )
}
