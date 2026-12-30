import 'server-only'
import { localCompanies } from '@/lib/check/local-companies'
import { sicForTrade } from '@/lib/check/local-links'
import { niceName } from '@/lib/check/public-report'
import { costTrendSentence } from '@/lib/cost-trend'
import { CREDENTIALS } from '@/lib/credentials'
import { warningsFor, type Warning } from '@/lib/doorstep'
import { activityOrEmpty, allListed, listedIn, type LocalActivity } from '@/lib/local-data'
import { INDEX_MIN_LISTED, LOCATIONS, REGION_PRICE_NOTE, coverageLine, covers, isIndexable, locationBySlug, type Location } from '@/lib/locations'
import { localGuideFor, type LocalGuide } from '@/lib/local-guides'
import { NATIONAL_SERVICES, type NationalService } from '@/lib/national-services'
import { openTrades, openTradesIn, type OpenTrade } from '@/lib/open-standard'
import { jobSlug } from '@/lib/quote-check'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { cardHead, homeScale, label, spread, ui } from '@/lib/pages/ui'
import { regsCheckerHref } from '@/lib/pages/building-regs'
import { planningSummary, type PlanningSummary } from '@/lib/planning'
import { curatedTowns } from '@/lib/check/coverage'
import { commonJobsHtml } from '@/lib/standard-briefs'
import { unmatchedDemand, type Demand } from '@/lib/recruitment'
import { shareImage } from '@/lib/share-cards'
import { CURATED_TOWNS, TOWN_TRADES, TOWNS, pricesFor, townBySlug, type Town, type TownTrade } from '@/lib/towns'

// Local landing pages for search, built from real Hobwell data:
//   /<town>               town hubs (High Wycombe, Marlow, Reading...)
//   /<trade>              every place with a page for that trade
//   /<trade>/<location>   one template for towns, counties and cities (see lib/locations.ts for the index rule)
// Plus /accountants and /web-developers, the UK-wide pages for professional services.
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

export function breadcrumbs(items: { name: string; href?: string }[]) {
  const parts = items.map((item, i) =>
    i === items.length - 1
      ? `<li aria-current="page" class="text-[#263E34]">${escapeHtml(item.name)}</li>`
      : `<li><a href="${item.href}" class="transition hover:text-[#244B3D]">${escapeHtml(item.name)}</a></li><li aria-hidden="true">›</li>`,
  )
  return `<nav aria-label="Breadcrumb" class="py-5 text-sm text-[#465245]"><ol class="flex flex-wrap items-center gap-2">${parts.join('')}</ol></nav>`
}

export const breadcrumbLd = (origin: string, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${origin}${item.path}` })),
})

export type BriefFor = { singular: string; briefTrade: string; example: string; range: [number, number] | null }

/** Where a page's brief comes from: the postcode shown as an example and the place name the brief page shows. */
const townPlace = (town: Town): BriefPlace => ({ postcode: (town.districts[1] ?? town.districts[0])?.code ?? 'HP13', area: town.name, districts: districtCodes(town) })

const tradeBrief = (trade: TownTrade): BriefFor => {
  const prices = pricesFor(trade.group)
  return { singular: trade.singular, briefTrade: trade.briefTrade, example: trade.example, range: [Math.min(...prices.map(p => p.low)), Math.max(...prices.map(p => p.high))] }
}

// Service + areaServed markup, so search engines know which trades Hobwell arranges in which towns and postcode
// districts. Hobwell is the provider of the matching service; the work itself is done by the businesses quoting.
const hobwellOrg = (origin: string) => ({ '@type': 'Organization', name: 'Hobwell', url: origin, logo: `${origin}/hobwell/icons/logo-512.png?v=2` })

const townArea = (town: Town) => [
  { '@type': 'City', name: town.name, containedInPlace: { '@type': 'AdministrativeArea', name: town.county } },
  ...town.districts.map(d => ({ '@type': 'Place', name: `${d.code}: ${d.places}`, address: { '@type': 'PostalAddress', postalCode: d.code, addressCountry: 'GB' } })),
]

const districtPlace = (code: string, name: string) => ({ '@type': 'Place', name, address: { '@type': 'PostalAddress', postalCode: code, addressCountry: 'GB' } })

const locationArea = (location: Location) => [
  location.kind === 'county'
    ? { '@type': 'AdministrativeArea', name: location.name, containedInPlace: { '@type': 'Country', name: 'United Kingdom' } }
    : { '@type': 'City', name: location.name, containedInPlace: { '@type': 'AdministrativeArea', name: location.within } },
  ...location.districts.map(d => districtPlace(d.code, `${d.code}: ${d.places}`)),
  ...location.postcodeAreas.map(a => districtPlace(a, `${a} postcode area`)),
]

const locationServiceLd = (origin: string, location: Location, trade: TownTrade, path: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: `${trade.plural} in ${location.name}`,
  serviceType: trade.service,
  description: `${trade.intro} Up to three quotes from checked local ${trade.plural.toLowerCase()}, free to post.`,
  url: `${origin}${path}`,
  provider: hobwellOrg(origin),
  areaServed: locationArea(location),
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
    itemListElement: TOWN_TRADES.map(t => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${t.plural} in ${town.name}`, serviceType: t.service, url: `${origin}/${t.slug}/${town.slug}` } })),
  },
})

/** The quick brief form. It hands the job to the brief page the same way the homepage does. */
/**
 * Where a job box sits. `area` names the brief's location only when the typed postcode is inside the place
 * (its `districts`, or whole `postcodeAreas` for cities), so a Marlow postcode typed on the Reading page isn't
 * labelled "Reading". Leave both empty on pages with no single place.
 */
export type BriefPlace = { postcode: string; area: string; districts?: readonly string[]; postcodeAreas?: readonly string[] }

export function briefForm(place: BriefPlace, trade: BriefFor | null) {
  // Short enough to fit the box on every screen; the label gives screen readers the fuller wording.
  const placeholder = 'What needs doing?'
  const label = trade ? `What does your ${trade.singular} need to do?` : placeholder
  const config = { trade: trade?.briefTrade ?? '', range: trade?.range ?? null, example: trade?.example ?? '', area: place.area, districts: place.districts ?? [], postcodeAreas: place.postcodeAreas ?? [], hint: place.postcode }
  return `
          <form id="town-brief" novalidate class="mt-6 w-full max-w-lg rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] p-1.5 shadow-[0_12px_32px_-16px_rgba(35,62,50,0.24)] transition focus-within:border-[#929E73] focus-within:ring-4 focus-within:ring-[#DDE2D5]/60">
            <div class="flex items-center gap-2 pl-3">
              <label for="town-job" class="sr-only">${escapeHtml(label)}</label>
              <input id="town-job" type="text" maxlength="500" placeholder="${escapeHtml(placeholder)}" aria-describedby="town-error" autocomplete="off" class="w-0 min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#465245]">
              <span class="h-7 w-px shrink-0 bg-[#E2E8D4]" aria-hidden="true"></span>
              <label for="town-postcode" class="sr-only">Postcode</label>
              <input id="town-postcode" type="text" maxlength="8" autocomplete="postal-code" placeholder="${escapeHtml(place.postcode)}" aria-describedby="town-error" class="w-16 shrink-0 bg-transparent py-2 text-sm uppercase outline-none placeholder:normal-case placeholder:text-[#465245] sm:w-20">
              <button type="submit" aria-label="Post a job for free" class="flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1B3B30] px-3.5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">
                <span class="hidden sm:inline">Post a job for free</span>${icon('arrow-right', 18)}
              </button>
            </div>
          </form>
          <p id="town-error" role="alert" class="mt-3 hidden max-w-md rounded-xl bg-[#FAF0DF] px-4 py-3 text-sm text-[#7A5A2B]"></p>
          ${trade ? `<p class="mt-3 text-xs text-[#465245]">Not sure what to write? <button type="button" id="town-example" class="border-b border-[#929E73] hover:text-[#244B3D]">Use an example</button></p>` : `<p class="mt-3 text-xs text-[#465245]">Your brief opens on the next page. Nothing is posted or booked.</p>`}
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
                // "HP135AB" becomes "HP13 5AB", so the district is always the part before the space.
                const code = postcode.value.trim().toUpperCase().replace(/\\s+/g, ' ').replace(/^([A-Z]{1,2}\\d[A-Z\\d]?)(\\d[A-Z]{2})$/, '$1 $2');
                if (text.length < 10) return show('Tell us a little more about the job, at least 10 characters.', job);
                if (!pattern.test(code)) return show('Enter your postcode or the first part of it, for example ' + config.hint + '.', postcode);
                const district = code.split(' ')[0];
                const inPlace = config.districts.includes(district) || config.postcodeAreas.includes((district.match(/^[A-Z]+/) || [''])[0]);
                try {
                  sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job: text, postcode: code, trade: config.trade || 'Not specified', range: config.range, area: inPlace ? config.area : '', createdAt: Date.now() }));
                  sessionStorage.removeItem('hobwell-brief-draft-v1');
                  sessionStorage.removeItem('hobwell-review-brief-v1');
                } catch {}
                location.href = '/brief';
              });
            })();
          </script>`
}


function stepsSection() {
  const steps = [
    ['Describe the job', 'In your own words, with your postcode. You get a reference number and a confirmation email.'],
    ['Up to three checked quotes', 'Your brief goes to up to three nearby professionals whose ID and insurance we’ve checked. Your name and number stay private.'],
    ['Choose, or don’t', 'Compare price, checks and track record side by side. Pay the professional directly. Hobwell never holds your money.'],
  ]
  return `
        <section aria-labelledby="steps-title" class="mt-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9">
          <h2 id="steps-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">How it works</h2>
          <ol class="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
            ${steps.map(([title, text], i) => `<li class="border-t border-[#DDE2D5] pt-4"><span class="text-sm tabular-nums text-[#929E73]">${i + 1}</span><h3 class="mt-2 text-sm text-[#263E34]">${title}</h3><p class="mt-1.5 text-[15px] leading-relaxed text-[#465245]">${text}</p></li>`).join('')}
          </ol>
          <p class="mt-6 text-sm text-[#465245]">Free to post. The professional you choose pays Hobwell one fixed fee. <a href="/open" class="${link}">See exactly how matching works</a></p>
        </section>`
}

/** "Nearby areas" on a town hub: the closest other town hubs, so they link to each other. */
function nearbyAreas(town: Town) {
  const towns = town.nearby.map(slug => townBySlug(slug)).filter((t): t is Town => Boolean(t))
  if (!towns.length) return ''
  const items = towns
    .map(t => `<li><a href="/${t.slug}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">${escapeHtml(t.name)}</a></li>`)
    .join('')
  return `
      <nav aria-labelledby="nearby-title" class="mt-6 py-10">
        <h2 id="nearby-title" class="flex items-center gap-2 text-sm text-[#465245]">${icon('map-pin', 15, 'text-[#929E73]')}Nearby areas</h2>
        <ul class="mt-3 flex flex-wrap gap-2">${items}</ul>
      </nav>`
}

function tradeJoinBox(placeName: string | null, trade: TownTrade | null) {
  const who = trade ? trade.singular : 'tradesperson'
  return `
        <section class="mb-10 mt-6 flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#F0F3E9] px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <h2 class="font-['Plus_Jakarta_Sans'] text-xl font-medium tracking-[-0.02em] text-[#263E34]">Are you ${escapeHtml(withArticle(who))}${placeName ? ` in ${escapeHtml(placeName)}` : ''}?</h2>
            <p class="mt-1 text-sm text-[#465245]">No sign-up fee, no monthly fee. You only pay a fixed fee when a customer chooses your quote, refunded if they never reply.</p>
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
                <span class="mt-1 text-sm text-[#465245]">Covers ${escapeHtml(areas)}</span>
                <span class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#263E34]">${icon('badge-check', 16, 'mt-0.5 text-[#244B3D]')}${checks}</span>
                <span class="mt-auto pt-4 text-xs text-[#465245]">${escapeHtml(track)}${trade.available ? '' : ' · Paused new work'}</span>
              </a>
            </li>`
}

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

/** /accountants and /web-developers: the town page layout, UK-wide, for small businesses and sole traders. */
export async function nationalServicePage(s: NationalService, origin: string) {
  const [template, listed, commonJobs] = await Promise.all([
    loadTemplate('town'),
    listedOrNone(openTrades().then(all => all.filter(t => t.services.includes(s.service)).sort((a, b) => b.trackRecord.wentAhead - a.trackRecord.wentAhead || a.businessName.localeCompare(b.businessName)).slice(0, 9))),
    commonJobsHtml(s.service).catch(() => ''),
  ])
  const path = `/${s.slug}`
  const plural = s.plural.toLowerCase()
  const lows = s.prices.filter(p => !p.unit).map(p => p.low)
  const brief: BriefFor = { singular: s.singular, briefTrade: s.service, example: s.example, range: lows.length ? [Math.min(...lows), Math.max(...s.prices.filter(p => !p.unit).map(p => p.high))] : null }
  const priceRows = s.prices.map(p => `<tr class="border-b border-[#DDE2D5]"><td class="py-3 pr-4">${escapeHtml(p.job)}</td><td class="whitespace-nowrap py-3 text-right tabular-nums">${pounds(p.low)}–${pounds(p.high)}${p.unit ? ` <span class="text-sm text-[#465245]">${escapeHtml(p.unit)}</span>` : ''}</td></tr>`).join('')
  const checkItems = [CREDENTIALS.identity.label, CREDENTIALS.insurance.label, s.extraCheck]
    .map(label => `<li class="flex items-start gap-3 border-t border-[#EEF0E9] py-3 first:border-t-0">${icon('check', 16, 'mt-0.5 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(label)}</span></li>`)
    .join('')
  const listing = listed.length
    ? `<ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${listed.map(nationalCard).join('')}</ul>
       <p class="mt-4 text-sm text-[#465245]">Listed by how many Hobwell jobs went ahead, then by name. Nobody can pay to appear here, and your brief is matched by the same fixed rules whoever is listed.</p>`
    : `<p class="mt-4 max-w-2xl rounded-xl border border-dashed border-[#DDE2D5] p-5 text-[15px] leading-relaxed text-[#465245]">No ${escapeHtml(plural)} have published a Hobwell record yet. Your brief still goes to checked ${escapeHtml(plural)} who cover your postcode.</p>`
  const faqHtml = s.faqs.map(([q, a]) => `<details class="group border-t border-[#DDE2D5] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#465245]">${escapeHtml(a)}</p></details>`).join('')
  const other = NATIONAL_SERVICES.filter(o => o.slug !== s.slug).map(o => `<li><a href="/${o.slug}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">${escapeHtml(o.plural)}</a></li>`).join('')
  const towns = TOWNS.map(t => `<li><a href="/${t.slug}" class="inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]">Trades in ${escapeHtml(t.name)}</a></li>`).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: s.plural }])}
      <section class="grid gap-10 pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:gap-20 lg:pb-16 lg:pt-8">
        <div>
          <p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span>Across the UK · for small businesses and sole traders</p>
          <h1 class="mt-6 max-w-2xl font-['Plus_Jakarta_Sans'] text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-balance text-[#263E34] sm:text-5xl lg:text-[3.4rem]">${escapeHtml(s.heading)}</h1>
          <p class="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[#465245]">${escapeHtml(s.intro)} Describe what you need and Hobwell sends it to up to three checked ${escapeHtml(plural)} who cover your postcode. Compare blind quotes on price, checks and track record. No per-lead fees, for you or them.</p>
          ${briefForm({ postcode: 'SW1A', area: '' }, brief)}
        </div>
        <aside aria-labelledby="checks-title" class="rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-8">
          <h2 id="checks-title" class="font-['Plus_Jakarta_Sans'] text-lg font-medium tracking-[-0.01em] text-[#263E34]">What we check first</h2>
          <ul class="mt-2">${checkItems}</ul>
          <p class="mt-3 text-sm leading-relaxed text-[#465245]">Checked against the official source before any brief is sent.</p>
        </aside>
      </section>

      <section aria-labelledby="prices-title" class="mt-6 grid gap-8 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 id="prices-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Typical prices in 2026</h2>
          <p class="mt-3 max-w-md text-[15px] leading-relaxed text-[#465245]">${escapeHtml(s.pricesNote)}</p>
        </div>
        <table class="w-full text-left text-[15px]">
          <caption class="sr-only">Typical prices for ${escapeHtml(plural)}</caption>
          <thead><tr class="border-b border-[#DDE2D5] text-sm text-[#465245]"><th scope="col" class="py-3 font-normal">Work</th><th scope="col" class="py-3 text-right font-normal">Typical price</th></tr></thead>
          <tbody>${priceRows}</tbody>
        </table>
        ${commonJobs}
      </section>

      <section aria-labelledby="listed-title" class="mt-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9">
        <h2 id="listed-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">${escapeHtml(s.plural)} with a public Hobwell record</h2>
        ${listing}
      </section>
      ${stepsSection()}

      <section aria-labelledby="faq-title" class="mt-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9">
        <h2 id="faq-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Questions</h2>
        <div class="mt-4 max-w-3xl border-b border-[#DDE2D5]">${faqHtml}</div>
      </section>

      <section class="mb-10 mt-6 flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#F0F3E9] px-6 py-5 sm:flex-row sm:items-center sm:px-8">
        <div>
          <h2 class="font-['Plus_Jakarta_Sans'] text-xl font-medium tracking-[-0.02em] text-[#263E34]">Are you ${escapeHtml(withArticle(s.singular))}?</h2>
          <p class="mt-1 text-sm text-[#465245]">No sign-up fee, no monthly fee, no per-lead fees. You only pay a fixed fee when a client chooses your quote, refunded if they never reply.</p>
        </div>
        <a href="/business" class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#244B3D] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Join Hobwell free${icon('arrow-right', 16)}</a>
      </section>

      <nav aria-labelledby="more-title" class="mt-6 py-10">
        <h2 id="more-title" class="text-sm text-[#465245]">More on Hobwell</h2>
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

/** Doorstep scam radar (lib/doorstep.ts): live warnings for the town's districts, or a quiet link to report one. */
function doorstepBox(town: Town, warnings: Warning[]) {
  const first = town.districts[0]?.code ?? ''
  const link = `/doorstep${first ? `?area=${encodeURIComponent(first)}` : ''}`
  if (!warnings.length) {
    return `
      <p class="mb-10 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-4 text-[15px] text-[#263E34]">${icon('door-open', 18, 'text-[#929E73]')}<span>Pushy doorstep caller in ${escapeHtml(town.name)}?</span><a href="${link}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Report it anonymously</a></p>`
  }
  return `
      <section aria-labelledby="doorstep-title" class="mb-10 mt-6 rounded-[22px] bg-[#FAF0DF] p-6 text-[#5C4A2E] sm:p-8">
        <h2 id="doorstep-title" class="flex items-center gap-3 font-['Plus_Jakarta_Sans'] text-xl font-medium tracking-[-0.02em] text-[#263E34]">${icon('alert-triangle', 20)}Doorstep warnings near ${escapeHtml(town.name)}</h2>
        <ul class="mt-3 flex flex-col gap-2 text-[15px] leading-relaxed">${warnings.slice(0, 3).map(w => `<li>${escapeHtml(w.text)}</li>`).join('')}</ul>
        <p class="mt-3 text-[15px] leading-relaxed">Don’t agree to anything on the day, and never pay cash upfront. <a href="/check" class="underline underline-offset-4">Check a business</a> or <a href="${link}" class="underline underline-offset-4">report a caller</a>.</p>
      </section>`
}

/**
 * Home projects granted planning permission here in the last 90 days (lib/planning.ts), and how to hire for one.
 * Counts by kind and district only, never addresses. Hidden until there's enough to say something.
 */
function planningBox(town: Town, s: PlanningSummary | null) {
  if (!s || s.total < 3) return ''
  const kinds = s.byKind.slice(0, 6).map(k => `<li class="flex items-baseline justify-between gap-4 border-t border-[#DDE2D5] py-2 text-[15px]"><span class="text-[#263E34]">${escapeHtml(k.kind)}</span><span class="tabular-nums text-[#465245]">${k.count}</span></li>`).join('')
  const busiest = s.byDistrict.slice(0, 3).map(d => `${escapeHtml(d.district)} (${d.count})`).join(', ')
  return `
      <section aria-labelledby="planning-title" class="mt-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9">
        <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div class="flex flex-col gap-4">
            <h2 id="planning-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Planning approved in ${escapeHtml(town.name)}</h2>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#465245] text-pretty">${s.total} home projects in ${escapeHtml(town.name)}’s postcode districts got planning permission in the last 90 days, most in ${busiest}. From the council’s planning register.</p>
            <p class="max-w-2xl text-[15px] leading-relaxed text-[#263E34] text-pretty">Got yours approved? Before you hire: get at least three written, itemised quotes for the approved plans, <a href="/check" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">check each company</a>, agree stage payments rather than a large deposit, and make sure building regulations sign-off is included.</p>
            <a href="/brief?service=${encodeURIComponent('Building & extensions')}&amp;utm_source=town-planning" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Get quotes for your project</a>
          </div>
          <div>
            <h3 class="text-sm text-[#465245]">What was approved</h3>
            <ul class="mt-2 border-b border-[#DDE2D5]">${kinds}</ul>
            <p class="mt-3 text-xs leading-relaxed text-[#465245]">Counted from council planning registers via UK PlanIt. We never show addresses.</p>
          </div>
        </div>
      </section>`
}

/** Towns app/api/local-register can answer for (one cached Companies House search each). */
const REGISTER_TOWNS = new Set(['high-wycombe', 'marlow', 'beaconsfield'])

/**
 * Real local companies from the public register, for the town hubs the register API covers. Moved here from the
 * homepage; the section stays hidden unless the town's companies load.
 */
function localRegisterSection(town: Town) {
  if (!REGISTER_TOWNS.has(town.slug)) return ''
  const name = escapeHtml(town.name)
  return `
      <section id="local-register" aria-labelledby="local-register-title" hidden data-register-town="${escapeHtml(town.slug)}" class="scroll-mt-6 py-10 lg:py-14">
        <div class="grid gap-8 lg:grid-cols-[0.8fr_1.7fr] lg:gap-16">
          <div>
            <p class="mb-4 flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#929E73]"></span>Real local records</p>
            <h2 id="local-register-title" class="font-['Plus_Jakarta_Sans'] text-[2rem] font-medium leading-[1.05] tracking-[-0.03em] text-balance text-[#263E34] sm:text-[2.5rem]">Look up any trade company around ${name} before you pay them.</h2>
            <p aria-live="polite" class="mt-4 text-pretty text-[15px] leading-relaxed text-[#465245]"><span data-register-total>Hundreds of</span> limited companies in the trades homeowners hire are registered here and have traded for two years or more. Six are shown, picked at random each day. Each page shows the company’s Companies House status, filing record and any warning signs.</p>
            <ul data-register-trades class="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm"></ul>
          </div>
          <div>
            <form action="/check" method="get" role="search" aria-label="Check a company" class="mb-6 flex flex-col gap-3 rounded-[24px] bg-[#244B3D] p-4 sm:flex-row sm:items-center sm:p-5">
              <label for="register-check" class="sr-only">Company name or number</label>
              <input id="register-check" name="q" type="text" required maxlength="80" autocomplete="off" spellcheck="false" placeholder="Their company name or number" class="h-12 w-full min-w-0 rounded-xl border border-transparent bg-[#FFFFFF] px-4 text-[15px] text-[#263E34] outline-none placeholder:text-[#6A7566] focus:border-[#244B3D] focus:ring-2 focus:ring-[#929E73]/40">
              <button type="submit" class="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C8A75A] px-5 text-[15px] font-medium text-[#0A1912] transition hover:bg-[#B8964A]">Check it now${icon('arrow-right', 16)}</button>
            </form>
            <p class="mb-3 text-sm text-[#465245]">Or pick one from the register:</p>
            <ul data-register-sample class="flex flex-col divide-y divide-[#EEF0E9] rounded-[28px] border border-[#DDE2D5] bg-[#FFFFFF] px-5 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:px-7"></ul>
            <p class="mt-3 text-xs text-[#6A7566]">From Companies House. Listed, not recommended.</p>
            <p class="mt-5 flex items-start gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-4 py-3.5 text-[15px] leading-snug text-[#263E34]">${icon('badge-check', 20, 'mt-0.5 text-[#244B3D]')}<span><span class="font-semibold">Can’t find them?</span> Sole traders aren’t on the register. <a href="/check#sole-traders" class="whitespace-nowrap font-medium text-[#244B3D] underline decoration-[#929E73] underline-offset-4 hover:decoration-[#244B3D]">Here’s what to ask them instead <span aria-hidden="true">→</span></a></span></p>
          </div>
        </div>
        <script>
          (() => {
            const section = document.getElementById('local-register');
            if (!section) return;
            const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
            fetch('/api/local-register?town=' + encodeURIComponent(section.dataset.registerTown))
              .then(res => (res.ok ? res.json() : null))
              .then(data => {
                if (!data || !data.total || !Array.isArray(data.sample) || !data.sample.length) return;
                section.querySelector('[data-register-total]').textContent = Number(data.total).toLocaleString('en-GB');
                section.querySelector('[data-register-trades]').replaceChildren(...data.trades.map(t => {
                  const link = el('a', 'text-[#465245] underline decoration-[#DDE2D5] underline-offset-4 transition hover:text-[#244B3D] hover:decoration-[#929E73]', t.label + ' · ' + Number(t.count).toLocaleString('en-GB'));
                  link.href = t.href;
                  const li = el('li');
                  li.append(link);
                  return li;
                }));
                section.querySelector('[data-register-sample]').replaceChildren(...data.sample.map(c => {
                  const link = el('a', 'group -mx-3 grid items-center gap-x-5 gap-y-2 rounded-xl px-3 py-4 transition hover:bg-[#F0F3E9] sm:grid-cols-[minmax(0,1fr)_auto_auto]');
                  link.href = '/check/' + encodeURIComponent(c.number);
                  const who = el('span', 'flex min-w-0 flex-col gap-0.5');
                  who.append(
                    el('span', 'truncate font-[Plus_Jakarta_Sans] text-[17px] font-medium tracking-[-0.01em] text-[#263E34] group-hover:text-[#244B3D]', c.name),
                    el('span', 'text-sm text-[#465245]', [c.trade, c.since ? 'Since ' + c.since : null, 'No. ' + c.number].filter(Boolean).join(' · ')),
                  );
                  link.append(
                    who,
                    el('span', 'inline-flex w-fit items-center gap-1.5 rounded-full bg-[#244B3D] px-3 py-1 text-xs font-medium text-[#FFFFFF]', '✓ Active · trading 2+ years'),
                    el('span', 'inline-flex items-center gap-1.5 text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4', 'Inspect record →'),
                  );
                  const li = el('li');
                  li.append(link);
                  return li;
                }));
                section.hidden = false;
                if (location.hash === '#local-register') section.scrollIntoView();
              })
              .catch(() => {});
          })();
        </script>
      </section>`
}

export async function townHubPage(town: Town, origin: string) {
  const [template, listed, doorstep, planning] = await Promise.all([
    loadTemplate('town'),
    listedOrNone(openTradesIn(districtCodes(town))),
    warningsFor(districtCodes(town)).catch(() => []),
    planningSummary(districtCodes(town), new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10)).catch(() => null),
  ])
  const path = `/${town.slug}`
  const cards = TOWN_TRADES.map(trade => {
    const prices = pricesFor(trade.group)
    const from = Math.min(...prices.map(p => p.low))
    const count = listed.filter(t => t.services.includes(trade.service)).length
    return `
            <li>
              <a href="/${trade.slug}/${town.slug}" class="group flex h-full flex-col rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]">
                <span class="flex items-center justify-between gap-3"><span class="text-base text-[#263E34]">${escapeHtml(trade.plural)}</span>${icon('arrow-right', 16, 'text-[#929E73] transition group-hover:translate-x-0.5 group-hover:text-[#244B3D]')}</span>
                <span class="mt-2 text-[15px] leading-relaxed text-[#465245]">${escapeHtml(trade.intro)}</span>
                <span class="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-[#465245]"><span>Typical jobs from £${from}</span><span>${count ? `${count} with a public record` : ''}</span></span>
              </a>
            </li>`
  }).join('')
  const districts = town.districts.map(d => `<li class="flex items-baseline gap-3 border-t border-[#DDE2D5] py-2.5"><span class="w-12 shrink-0 text-sm tabular-nums text-[#263E34]">${escapeHtml(d.code)}</span><span class="text-[15px] text-[#465245]">${escapeHtml(d.places)}</span></li>`).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: town.name }])}
      <section class="grid gap-12 pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-center lg:gap-20 lg:pb-16 lg:pt-8">
        <div>
          <p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span>${escapeHtml(town.name)}, ${escapeHtml(town.county)}</p>
          <h1 class="mt-6 max-w-2xl ${ui.h1}">Checked tradespeople in ${escapeHtml(town.name)}</h1>
          <p class="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-[#465245]">Describe the job and add your postcode. Hobwell sends it to up to three local professionals whose ID and insurance we’ve checked, and you compare their quotes. Free to post, nothing booked until you choose.</p>
          ${briefForm(townPlace(town), null)}
        </div>
        ${spread({
          src: '/hobwell/img/town.webp',
          alt: 'A quiet street of red-brick Victorian terraced houses with sage green and cream front doors and lavender in the front gardens',
          tag: 'Local, and checked.',
          badge: town.name,
          caption: `Checked tradespeople across ${town.name}.`,
          captionRight: town.districts.length > 1 ? `${town.districts[0].code}–${town.districts[town.districts.length - 1].code}` : town.districts[0]?.code,
          card: `<aside aria-labelledby="areas-title" class="rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_34px_70px_-34px_rgba(35,62,50,0.5)] sm:px-7 sm:py-6">
          <h2 id="areas-title" class="flex items-center justify-between gap-3 border-b border-[#EEF0E9] pb-4 font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-[#465245]"><span>Areas covered</span><span>${escapeHtml(town.name)}</span></h2>
          <ul class="mt-2">${districts}</ul>
        </aside>`,
        })}
      </section>

      <section aria-labelledby="trades-title" class="py-10">
        <h2 id="trades-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Find a professional by trade</h2>
        <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${cards}</ul>
      </section>
      ${localRegisterSection(town)}
      ${doorstepBox(town, doorstep)}
      ${planningBox(town, planning)}
      ${stepsSection()}
      ${tradeJoinBox(town.name, null)}
      ${nearbyAreas(town)}`

  return homeScale(renderPage(
    template,
    {
      title: `Checked tradespeople in ${town.name} — Hobwell`,
      description: `Find plumbers, electricians, heating engineers and more in ${town.name}. Up to three checked local quotes, typical prices, and no booking fees.`,
      url: `${origin}${path}`,
      // Same thin-page rule as the trade pages: a town hub is only indexed once checked businesses cover it.
      noindex: listed.length < INDEX_MIN_LISTED,
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: town.name, path }]), townHubLd(origin, town, path)],
    },
    body,
  ))
}

// ---- /<trade>/<location>: plumbers in Reading, electricians in Buckinghamshire, plumbers in Manchester ----

/** The Building Regulations checker answer each trade page links to. */
const REGS_JOB_FOR_TRADE: Record<string, string> = { plumbers: 'bathroom', 'heating-engineers': 'boiler', electricians: 'electrics', handymen: 'wall', gardeners: 'fence' }

const pill = 'inline-flex items-center rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-1.5 text-sm text-[#263E34] transition hover:border-[#929E73] hover:text-[#244B3D]'
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The example postcode in the job box: a real district in the place. */
const locationPlace = (location: Location): BriefPlace => ({
  postcode: (location.districts[1] ?? location.districts[0])?.code ?? `${location.postcodeAreas[0] ?? 'HP'}1`,
  area: location.name,
  districts: location.districts.map(d => d.code),
  postcodeAreas: location.postcodeAreas,
})

const faqHtml = (faqs: string[][]) =>
  faqs.map(([q, a]) => `<details class="group border-t border-[#EEF0E9] py-4 first:border-t-0"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#465245]">${escapeHtml(a)}</p></details>`).join('')

/** Local questions, built only from the checked facts in lib/locations.ts. A place without facts gets none. */
function localFaqs(location: Location, trade: TownTrade): string[][] {
  const f = location.facts
  if (!f) return []
  const here = location.name
  const out: string[][] = []
  if (f.hardWater && (trade.slug === 'plumbers' || trade.slug === 'heating-engineers')) {
    out.push([`Is the water hard in ${here}?`, `Yes. ${here} is in a hard water area, so limescale builds up in taps, showers, kettles and boilers. When a new boiler goes in, ask about a scale reducer and a system filter: installers in hard water areas usually fit them, and they help the boiler last.`])
  }
  if (f.housing && trade.slug === 'electricians') {
    out.push([`What should I know about wiring in older homes in ${here}?`, `${f.housing} Older homes can still have original wiring or an old fuse box. An electrician can test it with an Electrical Installation Condition Report (EICR) and tell you whether it needs a new consumer unit or a rewire. New circuits must be done by a registered electrician, who notifies building control.`])
  }
  if (f.housing && trade.slug === 'plumbers') {
    out.push([`Could an older home in ${here} have lead pipes?`, `${f.housing} Homes built before about 1970 can still have lead water pipes. A plumber can check the pipe where it comes into the house and quote to replace it.`])
  }
  if (f.conservation && trade.slug === 'gardeners') {
    out.push([`Do I need permission to cut back trees in ${here}?`, `${f.conservation} In a conservation area you must give the council six weeks’ notice before cutting back or felling most trees, and trees with a preservation order need consent wherever they are. A good gardener will check before starting.`])
  }
  if (f.conservation && trade.slug === 'handymen') {
    out.push([`Are there rules on changing windows, doors or fences in ${here}?`, `${f.conservation} In conservation areas some changes to the front of a house, such as windows, doors or boundary walls, can need permission, and listed buildings need consent for most changes. Check with the council before work on an older home.`])
  }
  if (f.flood && (trade.slug === 'gardeners' || trade.slug === 'handymen' || trade.slug === 'plumbers')) {
    out.push([`Is ${here} at risk of flooding?`, `${f.flood} Check the Environment Agency’s long-term flood risk service for your address before major garden, drainage or ground-floor work.`])
  }
  if (f.landscape && (trade.slug === 'gardeners' || trade.slug === 'handymen')) {
    out.push([`Are there extra planning rules in the countryside around ${here}?`, `${f.landscape} Check with the council before building an outbuilding, extension or new boundary wall.`])
  }
  out.push([`Who handles planning and building control in ${here}?`, `${f.planning} Work such as new electrical circuits, boiler installs and structural changes needs building regulations sign-off. Registered installers, for example Gas Safe engineers and electricians in a competent person scheme, can certify most of their own work.`])
  return out
}

/** A listed business, showing which of its districts are in this place. */
function locationCard(trade: OpenTrade, location: Location) {
  const local = trade.areas.filter(area => covers(location, area))
  const shown = local.slice(0, 5).join(', ') + (local.length > 5 ? ` +${local.length - 5}` : '')
  const checks = trade.credentials.map(c => escapeHtml(c.label)).join(' · ')
  const track = trade.trackRecord.wentAhead ? `${plural(trade.trackRecord.wentAhead, 'Hobwell job', 'Hobwell jobs')} went ahead in the last year` : 'New to Hobwell'
  return `
            <li>
              <a href="/r/${escapeHtml(trade.id)}" class="group flex h-full flex-col rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]">
                <span class="flex items-start justify-between gap-3"><span class="text-base text-[#263E34]">${escapeHtml(trade.businessName)}</span>${icon('arrow-up-right', 16, 'text-[#929E73] transition group-hover:text-[#244B3D]')}</span>
                <span class="mt-1 text-sm text-[#465245]">${escapeHtml(trade.trade)} · ${escapeHtml(shown)}</span>
                <span class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#263E34]">${icon('badge-check', 16, 'mt-0.5 text-[#244B3D]')}${checks}</span>
                <span class="mt-auto pt-4 text-xs text-[#465245]">${escapeHtml(track)}${trade.available ? '' : ' · Paused new work'}</span>
              </a>
            </li>`
}

/** The real local numbers, shown only when there are some. */
function localPicture(location: Location, trade: TownTrade, listed: number, activity: LocalActivity) {
  if (!listed && !activity.posted) return ''
  const stats = [
    [String(listed), `checked ${listed === 1 ? trade.singular : trade.plural.toLowerCase()} with a public record`],
    ...(activity.posted ? [[String(activity.posted), `${activity.posted === 1 ? 'job' : 'jobs'} posted in the last 12 months`]] : []),
    ...(activity.wentAhead ? [[String(activity.wentAhead), `${activity.wentAhead === 1 ? 'job' : 'jobs'} customers say went ahead`]] : []),
  ]
  const districts = activity.byDistrict.slice(0, 8).map(d => `<li class="flex items-baseline justify-between gap-4 border-t border-[#EEF0E9] py-2.5 text-[15px] first:border-t-0"><span class="tabular-nums text-[#263E34]">${escapeHtml(d.code)}</span><span class="text-[#465245]">${plural(d.count, 'job', 'jobs')}</span></li>`).join('')
  return `
        <div class="${ui.card} p-6 sm:p-8">
          ${cardHead(`${trade.plural} on Hobwell`, location.name)}
          <dl class="mt-6 grid gap-6 sm:grid-cols-3">${stats.map(([n, label]) => `<div><dt class="sr-only">${escapeHtml(label)}</dt><dd><span class="block font-['Plus_Jakarta_Sans'] text-4xl font-medium tracking-[-0.03em] text-[#263E34]">${n}</span><span class="mt-1 block text-sm text-[#465245]">${escapeHtml(label)}</span></dd></div>`).join('')}</dl>
          ${districts ? `<h3 class="mt-8 ${ui.mono}">Where jobs were posted</h3><ul class="mt-2 max-w-md">${districts}</ul>` : ''}
          <p class="mt-5 text-[13px] text-[#465245]">Counted from real Hobwell briefs and quotes. We never show what customers wrote or where they live.</p>
        </div>`
}

// "Need someone urgently?": what to do in the first few minutes, from the official safety lines, and what to ask
// about out-of-hours prices. No price figures: we don't have reliable local out-of-hours rates to quote.
const EMERGENCY: Record<string, { first: string[]; when: string }> = {
  plumbers: {
    first: [
      'Turn off the water at the stopcock, usually under the kitchen sink or where the pipe comes into the house. Turn it clockwise.',
      'If water is near sockets, lights or the fuse box, switch the electricity off at the fuse box, if it’s safe to reach.',
      'Open the cold taps to drain the pipes, and catch drips with towels and buckets.',
    ],
    when: 'A burst pipe, water coming through a ceiling, or no water at all usually can’t wait. A dripping tap or a slow drain can.',
  },
  'heating-engineers': {
    first: [
      'If you smell gas or think there’s a leak, call the National Gas emergency line on 0800 111 999, any time, day or night. It’s free.',
      'Open doors and windows, turn off the gas at the meter if you can, and don’t use light switches, flames or electrical switches.',
      'If anyone feels unwell (headache, dizziness, nausea), get them into fresh air: it can be carbon monoxide.',
    ],
    when: 'A gas smell is always an emergency: call 0800 111 999 first. No heating or hot water in winter, especially with young children or older people at home, usually can’t wait either.',
  },
  electricians: {
    first: [
      'If something is sparking, smoking or smells of burning, switch off at the fuse box (consumer unit) if it’s safe to reach. If there’s a fire, call 999.',
      'If the power is off in your whole street, it’s a power cut: call 105, the free national power cut line.',
      'If one circuit keeps tripping, leave it off and unplug everything on it before trying again.',
    ],
    when: 'Sparking, burning smells, or water near electrics need help straight away. A single socket that’s stopped working can wait.',
  },
}

const TRADE_PHOTO_ALT: Record<string, string> = {
  plumbers: 'A Belfast sink with a brass mixer tap, the oak cabinet below open to show tidy copper pipework',
  'heating-engineers': 'A white combi boiler on a sage green wall above neatly clipped copper pipes',
  electricians: 'A brass light switch and new double socket on a sage green hallway wall, under a warm pendant light',
  handymen: 'New oak floating shelves with books and ceramics, beside a rehung panel door and a canvas tool roll',
  gardeners: 'A new timber fence, freshly edged lawn and a gravel border with lavender in morning light',
}

/**
 * "Local companies to check": active limited companies registered in the town whose SIC codes match this trade,
 * each linking to its /check page. Only for curated towns, so the set search engines index stays the capped one
 * (lib/check/local-companies.ts). From the register, so it says plainly they aren't Hobwell-checked or endorsed.
 */
async function localCompaniesSection(location: Location, trade: TownTrade) {
  const town = (await curatedTowns().catch(() => CURATED_TOWNS)).find(t => t.slug === location.slug)
  const codes = sicForTrade(trade.slug)
  if (!town || !codes.length) return ''
  // Firms trading two years or more, the ones homeowners look for, checked on Hobwell first, then longest trading.
  const twoYearsAgo = new Date(Date.now() - 2 * 365.25 * 86_400_000).toISOString().slice(0, 10)
  const [found, listed] = await Promise.all([localCompanies(town).catch(() => []), openTrades().catch(() => [] as OpenTrade[])])
  const records = new Map(listed.filter(t => t.companyNumber).map(t => [t.companyNumber as string, t.id]))
  const companies = found
    .filter(c => c.sic.some(code => codes.includes(code)) && c.incorporated && c.incorporated <= twoYearsAgo)
    .sort((a, b) => Number(records.has(b.number)) - Number(records.has(a.number)) || (a.incorporated ?? '9999').localeCompare(b.incorporated ?? '9999'))
    .slice(0, 12)
  if (!companies.length) return ''
  const items = companies
    .map(c => {
      const record = records.get(c.number)
      const status = record
        ? `<span class="inline-flex items-center gap-1.5 text-[13px] text-[#244B3D]">${icon('badge-check', 14, 'text-[#244B3D]')}Checked on Hobwell</span>`
        : `<span class="text-[13px] text-[#465245]">Not checked by Hobwell yet</span>`
      const claim = record ? '' : `<a href="/business?claim=${encodeURIComponent(c.number)}&amp;utm_source=town&amp;utm_medium=register" class="mt-2 self-start text-[13px] text-[#465245] underline decoration-[#DDE2D5] underline-offset-4 hover:text-[#244B3D]">Your company? Get checked free<span class="sr-only">: ${escapeHtml(niceName(c.name))}</span></a>`
      return `<li class="flex h-full flex-col rounded-2xl border border-[#EEF0E9] bg-[#FFFFFF] p-4 shadow-[0_18px_40px_-30px_rgba(35,62,50,0.45)] transition hover:border-[#929E73]"><a href="${record ? `/r/${encodeURIComponent(record)}` : `/check/${encodeURIComponent(c.number)}`}" class="group flex flex-1 flex-col gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73]"><span class="font-mono text-[10px] uppercase tracking-[0.16em] text-[#465245]">${escapeHtml(trade.plural)}</span><span class="text-[15px] text-[#263E34] decoration-[#929E73] underline-offset-4 group-hover:underline">${escapeHtml(niceName(c.name))}</span><span class="pt-1 text-[13px] text-[#465245]">Trading since ${escapeHtml((c.incorporated ?? '').slice(0, 4))} · Company ${escapeHtml(c.number)}</span><span class="mt-auto pt-2">${status}</span></a>${claim}</li>`
    })
    .join('')
  return `
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${items}</ul>
          <p class="mt-4 text-[13px] leading-relaxed text-[#465245]">Active companies from Companies House trading two years or more, those checked on Hobwell first. Being shown here isn’t a recommendation: “Checked on Hobwell” means their ID and insurance have been confirmed, and a company without it hasn’t been checked by Hobwell. <a href="/check" class="${ui.link}">Check any company</a></p>`
}

/** The local guide's topics as fold-out rows in one card: the first is open, the rest are a tap away. */
function localGuideSection(guide: LocalGuide | null) {
  if (!guide) return ''
  const items = guide.sections
    .map(
      (s, i) => `
          <details class="group border-t border-[#EEF0E9] first:border-t-0"${i === 0 ? ' open' : ''}>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
              <h3 class="${ui.h3}">${escapeHtml(s.heading)}</h3>
              ${icon('plus', 18, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}
            </summary>
            <div class="pb-6">
              ${s.paragraphs.map(p => `<p class="mt-2 first:mt-0 ${ui.body}">${escapeHtml(p)}</p>`).join('')}
              ${s.points?.length ? `<ul class="mt-4 flex flex-col gap-2.5">${s.points.map(p => `<li class="flex items-start gap-3 text-[15px] leading-relaxed text-[#263E34]">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span>${escapeHtml(p)}</span></li>`).join('')}</ul>` : ''}
              ${s.links?.length ? `<p class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">${s.links.map(l => `<a href="${escapeHtml(l.href)}" class="${ui.link}">${escapeHtml(l.label)}</a>`).join('')}</p>` : ''}
            </div>
          </details>`,
    )
    .join('')
  return `
        <div class="${ui.card} px-6 py-2 sm:px-8">${items}</div>`
}

export async function tradeLocationPage(location: Location, trade: TownTrade, origin: string) {
  const guide = localGuideFor(trade.slug, location.slug)
  const [template, all, activity, demand, companiesSection, commonJobs] = await Promise.all([
    loadTemplate('town'),
    allListed(),
    activityOrEmpty(trade.service, location),
    unmatchedDemand().catch(() => [] as Demand[]),
    localCompaniesSection(location, trade).catch(() => ''),
    commonJobsHtml(trade.service).catch(() => ''),
  ])
  const listed = listedIn(all, location, trade.service).sort((a, b) => b.trackRecord.wentAhead - a.trackRecord.wentAhead || a.businessName.localeCompare(b.businessName))
  const waiting = demand.filter(d => d.service === trade.service && covers(location, d.outward)).reduce((sum, d) => sum + d.count, 0)
  const tradePath = `/${trade.slug}`
  const path = `${tradePath}/${location.slug}`
  const parent = location.parent ? locationBySlug(location.parent) : undefined
  const tradeName = trade.plural.toLowerCase()
  const prices = pricesFor(trade.group)
  const priceRows = prices.map(p => `<tr class="border-b border-[#DDE2D5]"><td class="py-3 pr-4"><a href="/cost/${jobSlug(p.job)}" class="text-[#263E34] underline decoration-[#DDE2D5] underline-offset-4 transition hover:decoration-[#929E73]">${escapeHtml(p.job)}</a></td><td class="whitespace-nowrap py-3 text-right tabular-nums">£${p.low}–£${p.high}</td></tr>`).join('')
  const checkItems = [CREDENTIALS.identity.label, CREDENTIALS.insurance.label, ...(trade.extraCheck ? [trade.extraCheck] : [])]
    .map(label => `<li class="flex items-center justify-between gap-3 border-b border-[#EEF0E9] py-2.5 last:border-b-0"><span class="text-[15px] leading-snug text-[#263E34]">${escapeHtml(label)}</span>${icon('check', 18, 'text-[#6F7C53]')}</li>`)
    .join('')
  const quotes = activity.quotes
  const codes = location.districts.map(d => d.code)
  const districtSpan = codes.length > 1 ? `${codes[0]}–${codes[codes.length - 1]}` : codes[0] ?? location.postcodeAreas.join(' · ')
  const eyebrow = location.kind === 'town' ? `${location.name}, ${location.within}` : `${location.name} · ${coverageLine(location)}`

  const listing = listed.length
    ? `<ul class="grid gap-4 sm:grid-cols-2">${listed.slice(0, 12).map(t => locationCard(t, location)).join('')}</ul>
       <p class="mt-5 text-[13px] text-[#465245]">Listed by how many Hobwell jobs went ahead, then by name. Nobody can pay to appear here, and your brief is matched by the same fixed rules whoever is listed.</p>`
    : `<p class="rounded-2xl bg-[#F0F3E9] px-5 py-4 text-[15px] leading-relaxed text-[#263E34]">No ${escapeHtml(tradeName)} in ${escapeHtml(location.name)} have published a Hobwell record yet. Your brief still goes to checked ${escapeHtml(tradeName)} who cover your postcode.</p>`

  const faqs = [
    [
      `How much does ${withArticle(trade.singular)} cost in ${location.name}?`,
      quotes
        ? `On Hobwell, the middle half of ${trade.singular} quotes in ${location.name} over the last 12 months ran from £${quotes.low} to £${quotes.high}, with a typical quote of £${quotes.median}, across ${quotes.count} quotes. Common single-visit jobs nationally run from £${Math.min(...prices.map(p => p.low))} to £${Math.max(...prices.map(p => p.high))}.`
        : `For common single-visit jobs, typical UK prices run from £${Math.min(...prices.map(p => p.low))} to £${Math.max(...prices.map(p => p.high))} with standard parts. ${REGION_PRICE_NOTE[location.region]} Evening, weekend and emergency visits usually cost more.`,
    ],
    ...(guide?.faqs ?? []),
    ...localFaqs(location, trade),
    ...(EMERGENCY[trade.slug]
      ? [[`What should I do in a ${trade.singular} emergency in ${location.name}?`, `${EMERGENCY[trade.slug].first[0]} ${EMERGENCY[trade.slug].when} Out-of-hours call-outs usually cost more, so ask for the call-out fee, hourly rate and any minimum charge before anyone comes.`]]
      : []),
    [`How does Hobwell check ${tradeName}?`, `Every professional’s ID and public liability insurance are checked before they receive a brief.${trade.extraCheck ? ` We also check ${trade.extraCheck.charAt(0).toLowerCase()}${trade.extraCheck.slice(1)}` : ''} Checks that expire are removed from matching until they’re renewed.`],
    ['Does it cost anything to post a job?', 'No. Posting a brief is free and nothing is booked until you choose a quote. The professional you choose pays Hobwell one fixed fee, which is never added to your price.'],
  ]
  // A local guide and the place's checked facts can ask the same question: keep the first of each.
  const seenQuestions = new Set<string>()
  const uniqueFaqs = faqs.filter(([q]) => !seenQuestions.has(q.toLowerCase()) && Boolean(seenQuestions.add(q.toLowerCase())))
  const crumbs = [
    { name: 'Home', href: '/', path: '/' },
    { name: trade.plural, href: tradePath, path: tradePath },
    ...(parent ? [{ name: parent.name, href: `${tradePath}/${parent.slug}`, path: `${tradePath}/${parent.slug}` }] : []),
    { name: location.name, path },
  ]

  // The page follows the homepage's rhythm rather than one repeated shape: a values strip under the hero, then
  // sections that alternate between "heading on top, content full width" and "heading beside content", one amber
  // band for urgent help, and a deep green band to close.
  const H2 = "font-['Plus_Jakarta_Sans'] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[#263E34] sm:text-[2.5rem]"
  const split = 'grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16'
  const topPrice = Math.max(...prices.map(p => p.high)) * 1.08
  const e = EMERGENCY[trade.slug]
  const nearbyPlaces = [...new Set([...(location.parent ? [location.parent] : []), ...location.nearby])].map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l))
  const steps = [
    ['Describe the job', 'In your own words, with your postcode. You get a reference number and a confirmation email.'],
    ['Up to three checked quotes', `It goes to up to three nearby ${tradeName} whose ID and insurance we’ve checked. Your name and number stay private.`],
    ['Choose, or don’t', 'Compare price, checks and track record side by side. Pay them directly: Hobwell never holds your money.'],
  ]
  const values = [
    ['badge-check', 'ID and insurance checked.', 'Before any brief.'],
    ['lock', 'Your number stays private.', 'Until you choose.'],
    ['receipt', 'Free to post.', 'Nothing is booked.'],
  ]

  const valuesStrip = `
      <section aria-label="What you can count on" class="grid gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] px-5 py-3.5 sm:grid-cols-3 sm:gap-8 sm:px-8">
        ${values.map(([i, strong, rest]) => `<p class="flex items-center gap-2.5 text-[13px] text-[#465245]">${icon(i, 18, 'text-[#465245]')}<span><span class="text-[#263E34]">${strong}</span> ${rest}</span></p>`).join('')}
      </section>`

  const pricesSection = `
      <section id="prices" aria-labelledby="prices-title" class="scroll-mt-8 pt-16 lg:pt-24">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div>
            ${label('Typical prices', 'mb-4')}
            <h2 id="prices-title" class="${H2}">Common ${escapeHtml(trade.singular)} jobs, typically priced</h2>
          </div>
          <p class="max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">${escapeHtml(REGION_PRICE_NOTE[location.region])} Evenings, weekends and emergencies usually cost more.</p>
        </div>
        <div class="mt-10 grid gap-10 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:p-9 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
          <div class="min-w-0">
            <h3 class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]">Single visit, standard parts</h3>
            <table class="mt-3 w-full text-left text-[15px]">
              <caption class="sr-only">Typical UK prices for ${escapeHtml(tradeName)}</caption>
              <thead class="sr-only"><tr><th scope="col">Job</th><th scope="col">Typical UK price</th></tr></thead>
              <tbody>${prices.map(p => `<tr class="border-t border-[#EEF0E9] first:border-t-0"><td class="py-3.5 pr-4"><a href="/cost/${jobSlug(p.job)}" class="text-[#263E34] decoration-[#929E73] underline-offset-4 hover:underline">${escapeHtml(p.job)}</a></td><td class="hidden w-36 py-3.5 pr-6 sm:table-cell" aria-hidden="true"><span class="relative block h-1.5 rounded-full bg-[#EEF0E9]"><span class="absolute inset-y-0 rounded-full bg-[#929E73]" style="left:${((p.low / topPrice) * 100).toFixed(1)}%;width:${(((p.high - p.low) / topPrice) * 100).toFixed(1)}%"></span></span></td><td class="whitespace-nowrap py-3.5 text-right font-['Plus_Jakarta_Sans'] font-medium text-[#263E34]">£${p.low}–£${p.high}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="min-w-0 border-t border-[#EEF0E9] pt-8 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
            ${quotes ? `<p class="mb-6 rounded-2xl bg-[#F0F3E9] px-5 py-4 text-[15px] leading-relaxed text-[#263E34]">On Hobwell in ${escapeHtml(location.name)}, a typical quote is <strong class="font-medium">£${quotes.median}</strong>, middle half £${quotes.low} to £${quotes.high} (${quotes.count} quotes, last 12 months).</p>` : ''}
            <h3 class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]">Start from a common job</h3>
            ${commonJobs ? commonJobs.replace('<div class="mt-6 flex flex-col gap-3">', '<div class="mt-3 flex flex-col gap-3">') : `<p class="mt-3 ${ui.body}">Describe the job in your own words and checked local ${escapeHtml(tradeName)} quote the real price.</p>`}
          </div>
        </div>
        <p class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#465245]">${/* The ONS figure measures building repair and maintenance, which garden work isn't. */ trade.slug === 'gardeners' ? '' : `<span>${costTrendSentence(ui.link)}</span>`}<a href="/cost" class="inline-flex items-center gap-1.5 text-[#244B3D] underline decoration-[#929E73] underline-offset-4 hover:text-[#1B3B30]">Prices for every job we cover<span aria-hidden="true">→</span></a></p>
      </section>
      <section aria-labelledby="quote-check-title" class="pt-8">
        <div class="grid gap-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:p-9 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12">
          <div>
            <h2 id="quote-check-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Already got a quote?</h2>
            <p class="mt-2 max-w-md text-[15px] leading-relaxed text-[#465245]">See if the price is fair against typical UK prices, and check the company on Companies House. Free, in a few seconds.</p>
          </div>
          <form action="/quote-check#result" method="get" class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-end">
            <div>
              <label for="trade-quote-job" class="mb-1.5 block text-sm text-[#465245]">The job</label>
              <select id="trade-quote-job" name="job" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#263E34] outline-none focus:border-[#929E73] focus:ring-2 focus:ring-[#929E73]/30">${prices.map(p => `<option value="${jobSlug(p.job)}">${escapeHtml(p.job)}</option>`).join('')}</select>
            </div>
            <div>
              <label for="trade-quote-price" class="mb-1.5 block text-sm text-[#465245]">They quoted (£)</label>
              <input id="trade-quote-price" name="price" type="number" inputmode="numeric" min="1" step="1" required placeholder="e.g. 140" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#263E34] outline-none placeholder:text-[#6A7566] focus:border-[#929E73] focus:ring-2 focus:ring-[#929E73]/30">
            </div>
            <button type="submit" class="h-[42px] rounded-xl bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">Check it</button>
          </form>
        </div>
      </section>`

  const guideSection = guide
    ? `
      <section id="before-you-hire" aria-labelledby="guide-title" class="scroll-mt-8 mt-16 border-t border-[#DDE2D5] pt-16 lg:mt-24 lg:pt-24">
        <div class="${split}">
          <div>
            ${label('Before you hire', 'mb-4')}
            <h2 id="guide-title" class="${H2}">${escapeHtml(guide.heading)}</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">${escapeHtml(guide.intro)}</p>
          </div>
          <div class="min-w-0">${localGuideSection(guide)}</div>
        </div>
      </section>`
    : ''

  const urgentSection = e
    ? `
      <section id="urgent" aria-labelledby="urgent-title" class="scroll-mt-8 pt-16 lg:pt-24">
        <div class="grid gap-8 rounded-[28px] bg-[#FAF0DF] p-6 text-[#3F3220] sm:p-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
          <div>
            <p class="mb-4 flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#5C4A2E]"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-[#C9883A]"></span>If it can’t wait</p>
            <h2 id="urgent-title" class="font-['Plus_Jakarta_Sans'] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[#3F3220] sm:text-[2.5rem]">Need ${escapeHtml(withArticle(trade.singular))} urgently?</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-[#5C4A2E]">${escapeHtml(e.when)}</p>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-[#5C4A2E]">Out-of-hours visits cost more. Before anyone comes, ask for the call-out fee, the hourly rate and any minimum charge, and check their ID and insurance.</p>
          </div>
          <div class="min-w-0 rounded-2xl bg-[#FFFFFF] p-6 shadow-[0_24px_50px_-36px_rgba(92,74,46,0.5)] sm:p-8">
            <h3 class="border-b border-[#F1E6D2] pb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#5C4A2E]">Do this first</h3>
            <ol class="flex flex-col">${e.first.map((step, i) => `<li class="flex items-start gap-4 border-t border-[#F1E6D2] py-4 text-[15px] leading-relaxed text-[#3F3220] first:border-t-0"><span aria-hidden="true" class="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FAF0DF] font-mono text-[11px] text-[#5C4A2E]">${i + 1}</span><span>${escapeHtml(step)}</span></li>`).join('')}</ol>
            <p class="mt-2 border-t border-[#F1E6D2] pt-4 text-sm leading-relaxed text-[#5C4A2E]">If it can wait until a working day, post your job: checked ${escapeHtml(tradeName)} who cover your postcode quote first.</p>
          </div>
        </div>
      </section>`
    : ''

  const recordNote = listed.length
    ? `<ul class="mt-6 grid gap-3">${listed.slice(0, 6).map(t => locationCard(t, location)).join('')}</ul><p class="mt-3 text-[13px] text-[#465245]">Listed by how many Hobwell jobs went ahead. Nobody can pay to appear here.</p>`
    : `<p class="mt-6 rounded-2xl border border-dashed border-[#DDE2D5] px-5 py-4 text-sm leading-relaxed text-[#465245]">No ${escapeHtml(tradeName)} here have a public Hobwell record yet. Your brief still goes to checked ${escapeHtml(tradeName)} who cover your postcode.</p>`
  const localSection = `
      <section id="local" aria-labelledby="local-title" class="scroll-mt-8 mt-16 border-t border-[#DDE2D5] pt-16 lg:mt-24 lg:pt-24">
        <div class="${split}">
          <div>
            ${label('Who’s local', 'mb-4')}
            <h2 id="local-title" class="${H2}">${escapeHtml(trade.plural)} around ${escapeHtml(location.name)}, on the record.</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">Businesses with a public Hobwell record, and registered companies you can check before you hire.</p>
            ${recordNote}
            ${waiting ? `<p class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#263E34]">${icon('bell', 16, 'mt-0.5 text-[#929E73]')}<span>${plural(waiting, 'homeowner', 'homeowners')} in ${escapeHtml(location.name)} ${waiting === 1 ? 'is' : 'are'} waiting for ${escapeHtml(withArticle(trade.singular))} right now. <a href="/jobs-waiting" class="${ui.link}">See jobs waiting</a></span></p>` : ''}
          </div>
          <div class="min-w-0 flex flex-col gap-6">
            ${localPicture(location, trade, listed.length, activity)}
            ${companiesSection || `<div class="rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:p-8"><p class="${ui.body}">Before you hire, <a href="/check" class="${ui.link}">check any company</a> on Companies House: its status, filing record and any warning signs.</p></div>`}
          </div>
        </div>
      </section>`

  const howSection = `
      <section id="how-it-works" aria-labelledby="how-title" class="scroll-mt-8 mt-16 border-t border-[#DDE2D5] pt-16 lg:mt-24 lg:pt-24">
        <div class="${split}">
          <div>
            ${label('How it works', 'mb-4')}
            <h2 id="how-title" class="${H2}">From a clear brief to the right ${escapeHtml(trade.singular)}.</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">Free to post, no booking fees. The professional you choose pays Hobwell one fixed fee, never a share of your job.</p>
            <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#town-brief" class="inline-flex h-11 items-center gap-2 rounded-xl bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Start your brief${icon('arrow-right', 16)}</a>
              <a href="/open" class="text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Exactly how jobs are shared</a>
            </div>
          </div>
          <ol class="grid min-w-0 gap-8 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:grid-cols-3 sm:p-9">${steps.map(([title, text], i) => `<li><span aria-hidden="true" class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F0F3E9] font-mono text-[11px] text-[#244B3D]">${i + 1}</span><h3 class="mt-4 text-[15px] font-medium text-[#263E34]">${title}</h3><p class="mt-1.5 text-sm leading-relaxed text-[#465245]">${text}</p></li>`).join('')}</ol>
        </div>
      </section>`

  const questionsSection = `
      <section id="questions" aria-labelledby="questions-title" class="scroll-mt-8 mt-16 border-t border-[#DDE2D5] pt-16 lg:mt-24 lg:pt-24">
        <div class="${split}">
          <div>
            ${label('Questions', 'mb-4')}
            <h2 id="questions-title" class="${H2}">Asked about ${escapeHtml(tradeName)} in ${escapeHtml(location.name)}.</h2>
            <p class="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-[#465245]">Straight answers to what people ask most before they book.</p>
          </div>
          <div class="min-w-0 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] px-6 py-2 shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] sm:px-8">${faqHtml(uniqueFaqs)}</div>
        </div>
      </section>`

  const areaCodes = location.kind === 'county'
    ? location.children.map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l)).map(l => `<a href="/${trade.slug}/${l.slug}" class="${ui.link}">${escapeHtml(l.name)}</a>`)
    : (location.kind === 'city' ? location.postcodeAreas.map(a => escapeHtml(a)) : location.districts.map(d => `<span title="${escapeHtml(d.places)}">${escapeHtml(d.code)}</span>`))
  const linkRow = (heading: string, items: string[]) => items.length ? `<div class="flex flex-wrap items-baseline gap-x-4 gap-y-2"><h3 class="font-mono text-[11px] uppercase tracking-[0.16em] text-[#465245]">${escapeHtml(heading)}</h3>${items.map(x => `<span class="text-sm text-[#263E34]">${x}</span>`).join('')}</div>` : ''
  const exploreSection = `
      <nav id="areas" aria-label="Areas and related pages" class="scroll-mt-8 mt-16 flex flex-col gap-4 border-t border-[#DDE2D5] pt-8 lg:mt-24">
        ${linkRow(location.kind === 'county' ? `Towns in ${location.name}` : `Areas covered in ${location.name}`, areaCodes)}
        ${linkRow(`Other trades in ${location.name}`, TOWN_TRADES.filter(t => t.slug !== trade.slug).map(t => `<a href="/${t.slug}/${location.slug}" class="${ui.link}">${escapeHtml(t.plural)}</a>`))}
        ${linkRow(`${trade.plural} nearby`, nearbyPlaces.map(n => `<a href="/${trade.slug}/${n.slug}" class="${ui.link}">${escapeHtml(n.name)}</a>`))}
      </nav>`

  const closingBand = `
      <section aria-labelledby="join-title" class="mb-20 mt-16 lg:mt-20">
        <div class="flex flex-col items-start justify-between gap-8 rounded-[28px] bg-[#244B3D] px-6 py-9 sm:flex-row sm:items-center sm:px-10 sm:py-11">
          <div class="flex items-start gap-4">
            ${icon('shield-check', 24, 'mt-1 text-[#C9D2B8]')}
            <div>
              <h2 id="join-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#FFFFFF] sm:text-[1.75rem]">Are you ${escapeHtml(withArticle(trade.singular))} in ${escapeHtml(location.name)}?</h2>
              <p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#D5DDC6]">No sign-up fee, no monthly fee. You only pay a fixed fee when a customer chooses your quote, refunded if they never reply.</p>
            </div>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
            <a href="/business" class="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FFFFFF] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">Join Hobwell free${icon('arrow-up-right', 16)}</a>
            <a href="/jobs-waiting#alerts" class="text-sm text-[#EEF1DF] underline decoration-[#C9D2B8] underline-offset-4">Not ready? Get job alerts</a>
          </div>
        </div>
      </section>`

  const body = `
      ${breadcrumbs(crumbs)}
      <section class="grid gap-12 pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-center lg:gap-20 lg:pb-16 lg:pt-8">
        <div>
          <p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span>${escapeHtml(eyebrow)}</p>
          <h1 class="mt-6 max-w-xl font-['Plus_Jakarta_Sans'] text-5xl font-medium leading-[1.02] tracking-[-0.03em] text-balance text-[#263E34] sm:text-6xl lg:text-[4rem]">${escapeHtml(trade.plural)} in ${escapeHtml(location.name)}</h1>
          <p class="mt-6 max-w-xl ${ui.lead}">${escapeHtml(trade.intro)} Describe the job and Hobwell sends it to up to three checked ${escapeHtml(tradeName)} who cover your postcode.</p>
          ${briefForm(locationPlace(location), tradeBrief(trade))}
        </div>
        <div class="hb-spread relative isolate mx-auto w-full min-w-0 max-w-[34rem] lg:mr-0 lg:max-w-[31rem]">
          <figure class="relative overflow-hidden rounded-[28px] bg-[#244B3D] shadow-[0_30px_60px_-34px_rgba(35,62,50,0.55)]">
            <div class="relative">
              <img src="/hobwell/img/trade-${trade.slug}.webp" alt="${escapeHtml(TRADE_PHOTO_ALT[trade.slug] ?? '')}" width="1200" height="900" class="aspect-[16/10] w-full object-cover" fetchpriority="high" decoding="async">
              <span class="absolute left-4 top-4 rounded-xl bg-[#244B3D]/90 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFFFFF] backdrop-blur-sm">Checked before they quote.</span>
              <span class="absolute bottom-4 right-4 rounded-full bg-[#FAF9F6]/90 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#263E34] backdrop-blur-sm">${escapeHtml(location.name)}</span>
            </div>
            <figcaption class="flex items-center justify-between gap-4 px-6 pb-14 pt-3 text-sm text-[#E7ECE2]">
              <span>${escapeHtml(trade.plural)}, close to home.</span>
              ${districtSpan ? `<span class="tabular-nums">${escapeHtml(districtSpan)}</span>` : ''}
            </figcaption>
          </figure>
          <article aria-labelledby="checks-title" class="hb-spread-card relative z-10 -mt-10 ml-5 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_34px_70px_-34px_rgba(35,62,50,0.5)] sm:ml-10 sm:px-7 sm:py-6">
            ${cardHead('What we check first', 'Before any brief')}
            <div class="mt-4 flex items-start justify-between gap-4">
              <div class="min-w-0">
                <h2 id="checks-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-normal leading-tight tracking-tight text-[#263E34]">Every ${escapeHtml(trade.singular)}</h2>
                <p class="mt-1 text-sm text-[#465245]">Checked against the official source</p>
              </div>
              <div class="shrink-0 rounded-xl bg-[#F0F3E9] px-4 py-2.5 text-center"><span class="block text-[15px] text-[#244B3D]">Free</span><span class="mt-0.5 block text-xs text-[#465245]">to post</span></div>
            </div>
            <ul class="mt-3">${checkItems}</ul>
            <a href="${regsCheckerHref(REGS_JOB_FOR_TRADE[trade.slug])}" class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#244B3D] px-4 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">Does it need Building Regulations approval?${icon('arrow-up-right', 16)}</a>
          </article>
        </div>
      </section>
      ${valuesStrip}
      ${pricesSection}
      ${guideSection}
      ${urgentSection}
      ${localSection}
      ${howSection}
      ${questionsSection}
      ${exploreSection}
      ${closingBand}`

  const html = renderPage(
    template,
    {
      title: `${trade.plural} in ${location.name}: checked local quotes — Hobwell`,
      description: guide?.description ?? `Find checked ${tradeName} in ${location.name}. ${trade.intro} Typical prices, what we check, and up to three local quotes with no booking fees.`,
      url: `${origin}${path}`,
      // A hand-written local guide is enough content of its own to index before any business is listed.
      noindex: !guide && !isIndexable(location, listed.length),
      image: shareImage(origin, 'trade', trade.slug, location.slug),
      jsonLd: [
        breadcrumbLd(origin, crumbs.map(c => ({ name: c.name, path: c.path }))),
        locationServiceLd(origin, location, trade, path),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: uniqueFaqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  )
  return html.replace('<html lang="en"', '<html lang="en" data-scale="home"')
}

/** /<trade>: every place with a page for this trade, counties first with their towns, then cities. */
export async function tradeIndexPage(trade: TownTrade, origin: string) {
  const [template, all, commonJobs] = await Promise.all([loadTemplate('town'), allListed(), commonJobsHtml(trade.service, 'Or start from a common job').catch(() => '')])
  const path = `/${trade.slug}`
  const offering = all.filter(t => t.services.includes(trade.service))
  const count = (l: Location) => listedIn(offering, l).length
  const note = (l: Location) => (count(l) ? `<span class="text-xs text-[#465245]">${plural(count(l), 'listed', 'listed')}</span>` : '')
  const counties = LOCATIONS.filter(l => l.kind === 'county')
  const cities = LOCATIONS.filter(l => l.kind === 'city')
  // Each row is one link the full width of the row, so it's an easy tap on a phone.
  const row = (l: Location) =>
    `<li class="border-t border-[#DDE2D5]"><a href="${path}/${l.slug}" class="group flex min-h-11 items-center justify-between gap-3 py-2 text-[15px] text-[#244B3D]"><span class="underline decoration-[#929E73] underline-offset-4 group-hover:text-[#263E34]">${escapeHtml(l.name)}</span>${note(l)}</a></li>`
  const countyBlocks = counties.map(c => {
    const towns = c.children.map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l))
    return `
          <li class="border-t border-[#263E34] pt-4">
            <a href="${path}/${c.slug}" class="flex min-h-11 items-center justify-between gap-3 text-lg text-[#263E34] hover:text-[#244B3D]"><span>${escapeHtml(trade.plural)} in ${escapeHtml(c.name)}</span>${note(c)}</a>
            <ul class="mt-2 flex flex-col">${towns.map(row).join('')}</ul>
          </li>`
  }).join('')
  const cityItems = cities.map(row).join('')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: trade.plural }])}
      <section class="grid gap-12 border-b border-[#DDE2D5] pb-14 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-center lg:gap-20 lg:pb-16">
        <div class="min-w-0">
          <p class="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#465245]"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span>Across the UK</p>
          <h1 class="mt-6 max-w-2xl ${ui.h1}">Checked ${escapeHtml(trade.plural.toLowerCase())} near you</h1>
          <p class="mt-6 max-w-xl ${ui.lead}">${escapeHtml(trade.intro)} Describe the job and add your postcode. Hobwell sends it to up to three checked ${escapeHtml(trade.plural.toLowerCase())} who cover it, wherever you are.</p>
          ${briefForm({ postcode: 'HP13', area: '' }, tradeBrief(trade))}
          ${commonJobs}
        </div>
        ${spread({
          src: `/hobwell/img/trade-${trade.slug}.webp`,
          alt: TRADE_PHOTO_ALT[trade.slug] ?? '',
          tag: 'Checked before they quote.',
          badge: 'Across the UK',
          caption: `${trade.plural}, close to home.`,
          captionRight: `${LOCATIONS.length} areas`,
          card: `<article class="rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] p-6 shadow-[0_34px_70px_-34px_rgba(35,62,50,0.5)] sm:px-7 sm:py-6">
            ${cardHead('What we check first', 'Before any brief')}
            <h2 class="mt-4 font-['Plus_Jakarta_Sans'] text-2xl font-normal leading-tight tracking-tight text-[#263E34]">Every ${escapeHtml(trade.singular)}</h2>
            <ul class="mt-3">${[CREDENTIALS.identity.label, CREDENTIALS.insurance.label, ...(trade.extraCheck ? [trade.extraCheck] : [])].map(l => `<li class="flex items-center justify-between gap-3 border-b border-[#EEF0E9] py-2.5 last:border-b-0"><span class="text-[15px] leading-snug text-[#263E34]">${escapeHtml(l)}</span>${icon('check', 18, 'text-[#6F7C53]')}</li>`).join('')}</ul>
          </article>`,
        })}
      </section>

      <section aria-labelledby="regions-title" class="pt-16 lg:pt-20">
        ${label('Where we work', 'mb-4')}
        <h2 id="regions-title" class="font-['Plus_Jakarta_Sans'] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[#263E34] sm:text-[2.5rem]">Find ${escapeHtml(trade.plural.toLowerCase())} by county and town.</h2>
        <ul class="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">${countyBlocks}</ul>
      </section>

      <section aria-labelledby="cities-title" class="mt-6 rounded-[28px] border border-[#EEF0E9] bg-[#FFFFFF] shadow-[0_30px_60px_-40px_rgba(35,62,50,0.4)] p-6 sm:p-9">
        <h2 id="cities-title" class="font-['Plus_Jakarta_Sans'] text-2xl font-medium tracking-[-0.02em] text-[#263E34] sm:text-[1.75rem]">Major cities</h2>
        <ul class="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">${cityItems}</ul>
      </section>
      ${stepsSection()}
      ${tradeJoinBox(null, trade)}`

  return homeScale(renderPage(
    template,
    {
      title: `${trade.plural} near you: checked local quotes — Hobwell`,
      description: `Find checked ${trade.plural.toLowerCase()} by county, town and city. ${trade.intro} Up to three local quotes, free to post.`,
      url: `${origin}${path}`,
      image: shareImage(origin, 'trade', trade.slug),
      jsonLd: [breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: trade.plural, path }])],
    },
    body,
  ))
}

