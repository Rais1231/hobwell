import 'server-only'
import { TOWN_PHOTOS } from '@/lib/town-photos'
import { closuresReport, type ClosuresReport } from '@/lib/research/closures'
import { AREA_TOWNS } from '@/lib/research/local-trades'
import { escapeHtml, safeJson } from '@/lib/page-template'
import { localCompanies, type LocalCompany } from '@/lib/check/local-companies'
import { sicForTrade } from '@/lib/check/local-links'
import { curatedTowns } from '@/lib/check/coverage'
import { niceName } from '@/lib/check/public-report'
import { COST_TREND } from '@/lib/cost-trend'
import { CREDENTIALS } from '@/lib/credentials'
import { warningsFor, type Warning } from '@/lib/doorstep'
import { activityOrEmpty, allListed, listedIn, type LocalActivity } from '@/lib/local-data'
import { localGuideFor, type LocalGuide } from '@/lib/local-guides'
import { LOCATIONS, REGION_PRICE_NOTE, coverageLine, covers, isIndexable, INDEX_MIN_LISTED, locationBySlug, type Location } from '@/lib/locations'
import { openTradesIn, type OpenTrade } from '@/lib/open-standard'
import { regsCheckerHref } from '@/lib/pages/building-regs'
import { shellPage } from '@/lib/pages/shell'
import { planningSummary, type PlanningSummary } from '@/lib/planning'
import { jobSlug } from '@/lib/quote-check'
import { unmatchedDemand, type Demand } from '@/lib/recruitment'
import { shareImage } from '@/lib/share-cards'
import { standardBriefs } from '@/lib/standard-briefs'
import { CURATED_TOWNS, TOWN_TRADES, pricesFor, townBySlug, type Town, type TownTrade } from '@/lib/towns'

// Town pages, trade-in-place pages and trade hubs on the new design (runs/2026-12-31-town-pages.md):
//   /<town>               townPage
//   /<trade>              tradeHubPage
//   /<trade>/<location>   tradePlacePage (towns, counties and cities, lib/locations.ts)
// Every feature of the old pages (lib/pages/town.ts) is kept; the words are new. Built from chapter 28 (Y-033 to
// Y-044), chapter 18 (G-012, G-017, G-054, G-060), chapter 26 (L2-004, L2-056), chapter 1 (I-041) and chapter 29.
// The index rule is unchanged: a town hub and a town or city trade page are indexed once INDEX_MIN_LISTED checked
// businesses cover them; counties always; a page with a local guide always (lib/locations.ts, app/sitemap.ts).

const e = escapeHtml
const ORIGIN = 'https://hobwell.co.uk'
const ext = (href: string, label: string) => `<a class="link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(label)}<span class="sr-only"> (opens in a new tab)</span></a>`
const anyLink = (href: string, label: string) => (/^https?:/.test(href) ? ext(href, label) : `<a class="link" href="${e(href)}">${e(label)}</a>`)
const withArticle = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`
const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

const GAS_SAFE = 'https://www.gassaferegister.co.uk/'
const WASTE = 'https://environment.data.gov.uk/public-register/view/search-waste-carriers-brokers'

// ---- What to check for each trade (evidence and sources: runs/2026-12-31-local-rebuild.md) ----

const TRADE_CHECKS: Record<string, { heading: string; points: string[]; ask: string[]; answer: string }> = {
  plumbers: {
    heading: 'How to check a plumber is registered',
    points: [
      `There’s no legal register for plumbers. Look them up on ${ext('https://www.watersafe.org.uk/', 'WaterSafe')}, the register of approved plumbers.`,
      `Any gas work, such as a boiler or gas hob, must be done by a Gas Safe registered engineer. Check their licence number on the ${ext(GAS_SAFE, 'Gas Safe Register')}.`,
    ],
    ask: ['Are you on WaterSafe or another approved plumber scheme?', 'Who will do any gas work, and what’s their Gas Safe licence number?'],
    answer: 'There’s no legal register for plumbers, so look them up on WaterSafe, the register of approved plumbers. Any gas work must be done by a Gas Safe registered engineer: check their licence number on the Gas Safe Register.',
  },
  'heating-engineers': {
    heading: 'How to check a heating engineer',
    points: [
      `Gas boilers must be fitted by a Gas Safe registered engineer. Their ID card has a licence number: check it on the ${ext(GAS_SAFE, 'Gas Safe Register')}, and check it covers boilers.`,
      `Oil boilers: look for ${ext('https://www.oftec.org/', 'OFTEC')} registration. Heat pumps: you need an ${ext('https://mcscertified.com/', 'MCS certified')} installer to get the Boiler Upgrade Scheme grant.`,
    ],
    ask: ['What’s your Gas Safe licence number?', 'Will you register the new boiler and give me the certificate?'],
    answer: 'Ask for their Gas Safe licence card and check the number on the Gas Safe Register, including that it covers boilers. For oil boilers look for OFTEC registration, and for heat pumps an MCS certified installer.',
  },
  electricians: {
    heading: 'How to check an electrician is qualified',
    points: [
      `Look them up on the ${ext('https://www.electricalcompetentperson.co.uk/', 'electrical competent person register')}, which covers NICEIC, NAPIT and the other schemes.`,
      'New circuits, a new fuse box and most bathroom work need Building Regulations sign-off. A registered electrician can certify it themselves, and you should get a certificate.',
    ],
    ask: ['Which scheme are you registered with?', 'Will I get a certificate and Building Regulations sign-off?'],
    answer: 'Look them up on the electrical competent person register, which covers NICEIC, NAPIT and the other approved schemes. A registered electrician can sign off work under building regulations themselves and give you a certificate.',
  },
  handymen: {
    heading: 'How to check a handyman',
    points: [
      'There’s no register for handymen, so ask for proof of insurance, and check their company if they have one.',
      'Gas work needs a Gas Safe engineer, and new electrical circuits need a registered electrician, whoever you hire.',
      `Taking rubbish away? They must be a registered waste carrier. Check on the ${ext(WASTE, 'Environment Agency waste carrier register')}: you can be fined if your waste is dumped.`,
    ],
    ask: ['Are you insured for this work?', 'If you take waste away, what’s your waste carrier number?'],
    answer: 'There’s no register for handymen, so ask for proof of insurance and check their company record if they have one. If they take waste away, check their number on the Environment Agency waste carrier register.',
  },
  gardeners: {
    heading: 'Does a gardener need a waste carrier licence?',
    points: [
      `Yes, if they take your garden waste away. Check them on the ${ext(WASTE, 'Environment Agency waste carrier register')}: you can be fined if your waste is fly-tipped.`,
      `For tree work, look for an ${ext('https://www.trees.org.uk/', 'Arboricultural Association approved contractor')}, and check with your council that the tree isn’t protected.`,
    ],
    ask: ['What’s your waste carrier registration number?', 'Will you check the tree isn’t protected before you start?'],
    answer: 'Yes, if they take your garden waste away: check them on the Environment Agency waste carrier register. For tree work, look for an Arboricultural Association approved contractor.',
  },
}

// ---- If it can't wait: first steps from the official emergency lines (sources linked on the page) ----

const URGENT: Record<string, { steps: string[]; source: [string, string]; waitOrNot: string }> = {
  plumbers: {
    steps: [
      'Turn the water off at your stopcock. It’s usually under the kitchen sink or where the pipe comes into the house.',
      'If water is near sockets or lights, switch the electricity off at the fuse box if you can reach it safely.',
      'A leak on the pavement or road is your water company’s to fix: call the number on your water bill.',
    ],
    source: ['https://www.ofwat.gov.uk/households/supply-and-standards/supply-pipes/', 'Ofwat: who is responsible for which pipe'],
    waitOrNot: 'A burst pipe or water through a ceiling can’t wait. A dripping tap can.',
  },
  'heating-engineers': {
    steps: [
      'Smell gas? Call the National Gas emergency line on 0800 111 999. It’s free, day or night.',
      'Open doors and windows, don’t use switches or flames, and turn the gas off at the meter if you can.',
      'Feeling dizzy, sick or a headache near a boiler or fire? Get into fresh air: it can be carbon monoxide.',
    ],
    source: ['https://www.nationalgas.com/safety-and-emergencies', 'National Gas: safety and emergencies'],
    waitOrNot: 'A gas smell is always an emergency. No heating in winter, with a baby or an older person at home, usually can’t wait either.',
  },
  electricians: {
    steps: [
      'Whole street off? It’s a power cut: call 105, the free power cut line.',
      'Something sparking or smelling of burning? Switch off at the fuse box if it’s safe to reach. If there’s a fire, call 999.',
      'One switch keeps tripping? Leave it off and unplug everything on that circuit.',
    ],
    source: ['https://www.powercut105.com/', '105: the power cut line'],
    waitOrNot: 'Sparks, burning smells or water near electrics need help now. One dead socket can wait.',
  },
}

const REGS_JOB: Record<string, string> = { plumbers: 'bathroom', 'heating-engineers': 'boiler', electricians: 'electrics', handymen: 'wall', gardeners: 'fence' }

// ---- Shared parts ----

type BriefPlace = { postcode: string; area: string; districts: readonly string[]; postcodeAreas: readonly string[] }
type BriefTrade = { singular: string; briefTrade: string; example: string; range: [number, number] | null }

const briefTrade = (trade: TownTrade): BriefTrade => {
  const prices = pricesFor(trade.group)
  return { singular: trade.singular, briefTrade: trade.briefTrade, example: trade.example, range: prices.length ? [Math.min(...prices.map(p => p.low)), Math.max(...prices.map(p => p.high))] : null }
}

/**
 * The job form. Same hand-off to /brief as the old pages and the homepage (same session keys and checks), so the
 * brief page opens with the job, postcode, trade and place filled in. The place is only named when the typed
 * postcode is inside it.
 */
function jobForm(place: BriefPlace, trade: BriefTrade | null) {
  const config = { trade: trade?.briefTrade ?? '', range: trade?.range ?? null, example: trade?.example ?? '', area: place.area, districts: place.districts, postcodeAreas: place.postcodeAreas, hint: place.postcode }
  const label = trade ? `What does your ${trade.singular} need to do?` : 'What needs doing?'
  return `
          <form id="town-brief" class="stack gap-3" novalidate aria-label="Get checked quotes">
            <div class="field" id="town-job-field">
              <label for="town-job">${e(label)}</label>
              <p class="hint" id="town-job-hint">Say what needs doing, in your own words.${trade ? ` <button type="button" id="town-example" class="plain link">Use an example</button>` : ''}</p>
              <p class="error" id="town-job-error" role="alert"></p>
              <textarea id="town-job" maxlength="500" rows="3" aria-describedby="town-job-hint town-job-error"></textarea>
            </div>
            <div class="field" id="town-postcode-field">
              <label for="town-postcode">Your postcode</label>
              <p class="hint" id="town-postcode-hint">Or the first part, like ${e(place.postcode)}</p>
              <p class="error" id="town-postcode-error" role="alert"></p>
              <input id="town-postcode" class="input-short" type="text" maxlength="8" autocomplete="postal-code" autocapitalize="characters" aria-describedby="town-postcode-hint town-postcode-error">
            </div>
            <div><button class="btn btn-main" type="submit">Get checked quotes</button></div>
            <p class="small">Free. Your brief opens on the next page to check before it’s sent. Nothing is booked until you choose.</p>
          </form>
          <script>
            (() => {
              const config = ${safeJson(config)};
              const form = document.getElementById('town-brief');
              const job = document.getElementById('town-job');
              const postcode = document.getElementById('town-postcode');
              const pattern = /^[A-Z]{1,2}\\d[A-Z\\d]?(?:\\s?\\d[A-Z]{2})?$/;
              const clear = field => { field.removeAttribute('aria-invalid'); document.getElementById(field.id + '-field').classList.remove('has-error'); };
              const show = (field, message) => { document.getElementById(field.id + '-error').textContent = message; document.getElementById(field.id + '-field').classList.add('has-error'); field.setAttribute('aria-invalid', 'true'); field.focus(); };
              [job, postcode].forEach(field => field.addEventListener('input', () => clear(field)));
              const example = document.getElementById('town-example');
              if (example) example.addEventListener('click', () => { job.value = config.example; clear(job); (postcode.value.trim() ? job : postcode).focus(); });
              form.addEventListener('submit', event => {
                event.preventDefault();
                const text = job.value.trim();
                const code = postcode.value.trim().toUpperCase().replace(/\\s+/g, ' ').replace(/^([A-Z]{1,2}\\d[A-Z\\d]?)(\\d[A-Z]{2})$/, '$1 $2');
                if (text.length < 10) return show(job, 'Tell us a bit more about the job, at least 10 characters');
                if (!pattern.test(code)) return show(postcode, 'Enter your postcode, or the first part of it, like ' + config.hint);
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

/** A real photo of the town (chapter 13): informative local detail, credited as its licence requires (F-066, F-067). */
function townPhoto(slug: string) {
  const p = TOWN_PHOTOS[slug]
  if (!p) return ''
  const base = `/hobwell/img/towns/${slug}`
  return `<figure class="town-photo stack gap-1">
            <img src="${base}-560.webp" srcset="${base}-560.webp 560w, ${base}-1120.webp 1120w" sizes="(min-width: 64rem) 24rem, calc(100vw - 2rem)" width="560" height="373" alt="${e(p.alt)}" decoding="async">
            <figcaption><p class="small">${e(p.place)}. Photo: ${ext(p.source, p.author)}, ${e(p.year)}, ${ext(p.licenceUrl, p.licence)}, cropped.</p></figcaption>
          </figure>`
}

function hero(label: string, title: string, lead: string, form: string, aside = '') {
  return `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-7 stack gap-4">
          <div class="stack gap-2">
            <p class="label">${label}</p>
            <h1 id="page-title" class="h1 h1--result">${title}</h1>
            <p class="lead">${lead}</p>
          </div>
          ${form}
        </div>
        ${aside ? `<aside class="span-4 start-9 stack gap-3" aria-label="Before you start">${aside}</aside>` : ''}
      </div>
    </section>`
}

// Design review (runs/2026-12-31-design-review.md): no alternating bands; space and headings separate sections.
// wide: the section uses the full row on desktop, for lists laid out 2 or 3 across (DK-062); text keeps its measure.
function section(id: string, heading: string, inner: string, opts: { tint?: boolean; intro?: string; level?: 'h2' | 'h3'; wide?: boolean } = {}) {
  const level = opts.level ?? 'h2'
  return `
    <section class="section section--short" aria-labelledby="${id}">
      <div class="container grid">
        <div class="${opts.wide ? 'span-12' : 'span-8'} stack gap-3">
          <${level} id="${id}" class="${level}">${heading}</${level}>
          ${opts.intro ? `<p>${opts.intro}</p>` : ''}
          ${inner}
        </div>
      </div>
    </section>`
}

/** The builder check, second on every local page (Y-036): the same company search as /check. */
function checkSection(placeName: string) {
  return `
    <section class="section section--short dark" aria-labelledby="check-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="check-title" class="h2">Already have someone in mind? Check them first</h2>
          <form class="stack gap-2" action="/check" method="get" role="search" aria-label="Check a builder" novalidate>
            <div class="field">
              <label for="q">Their company name, number or phone number</label>
              <div class="search">
                <input id="q" name="q" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" data-suggest-go data-suggest-status="q-status">
                <button class="btn btn-main" type="submit">Check this builder</button>
                <ul id="q-list" class="suggest" role="listbox" aria-label="Matching companies" hidden></ul>
              </div>
              <p id="q-status" class="sr-only" role="status"></p>
            </div>
          </form>
          <p class="small">Free, no sign-up, and they’re never told. You’ll see whether the company is trading, files on time and has any banned directors, from records never more than a day old. Works for any company, in ${e(placeName)} or anywhere. Sole traders aren’t on the register: <a class="link" href="/check#sole-traders">what to ask them instead</a>.</p>
        </div>
      </div>
    </section>`
}

function howItWorks(tradeWord: string) {
  return section('how-title', 'How checked quotes work', `
          <ol class="steps-list">
            <li>Describe the job and add your postcode. You get a reference number and a confirmation email.</li>
            <li>It goes to up to 3 nearby ${e(tradeWord)} whose ID and insurance Hobwell has checked. Your name and number stay private until you choose.</li>
            <li>Compare their prices, checks and track record. Choose one, or nobody. You pay them directly: Hobwell never holds your money.</li>
          </ol>
          <p>Free for you. The business you choose pays Hobwell one fixed fee. <a class="link" href="/open">Exactly how jobs are shared</a></p>
          <div><a class="btn btn-secondary" href="#town-brief">Describe your job</a></div>`)
}

function joinBand(who: string, placeName: string | null) {
  return `
    <section class="section section--short tint" aria-labelledby="join-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="join-title" class="h2">Are you ${e(withArticle(who))}${placeName ? ` in ${e(placeName)}` : ''}?</h2>
          <p>Joining is free, with no monthly fee. You pay one fixed fee only when a homeowner chooses your quote, refunded if they don’t get in touch within 7 days.</p>
          <ul class="link-list inline-links"><li><a class="link" href="/business">Join for free</a></li><li><a class="link" href="/jobs-waiting#alerts">Get job alerts instead</a></li></ul>
        </div>
      </div>
    </section>`
}

function faqSection(id: string, heading: string, faqs: [string, string][]) {
  const items = faqs.map(([q, a]) => `<details class="qa-item"><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('')
  return section(id, heading, `<div>${items}</div>`)
}

const faqLd = (faqs: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${ORIGIN}${item.path}` })),
})
const hobwellOrg = { '@type': 'Organization', name: 'Hobwell', url: ORIGIN, logo: `${ORIGIN}/hobwell/icons/logo-512.png?v=3` }
const postcodePlace = (code: string, name: string) => ({ '@type': 'Place', name, address: { '@type': 'PostalAddress', postalCode: code, addressCountry: 'GB' } })

/** A business with a public Hobwell record (ID and insurance checked, opted in to the open directory). */
function listedItem(t: OpenTrade, location: Location | null) {
  const areas = location ? t.areas.filter(a => covers(location, a)) : t.areas
  const shown = areas.slice(0, 5).join(', ') + (areas.length > 5 ? ` +${areas.length - 5}` : '')
  const track = t.trackRecord.wentAhead ? `${count(t.trackRecord.wentAhead, 'Hobwell job', 'Hobwell jobs')} went ahead in the last year` : 'New to Hobwell'
  return `<li><a class="link" href="/r/${e(t.id)}">${e(t.businessName)}</a><span class="row-note">${e(t.trade)} · covers ${e(shown)}</span><span class="row-note">Checked: ${t.credentials.map(c => e(c.label)).join(', ')}</span><span class="row-note">${e(track)}${t.available ? '' : ' · Not taking new work just now'}</span></li>`
}

/** Hobwell research for this town (G-054, G-063, A-053): the closures study's figures when ready, always the links. */
function researchPart(slug: string, placeName: string, closures: ClosuresReport | null) {
  const f = closures?.towns.find(t => t.slug === slug)
  const year = closures?.from.slice(0, 4)
  const period = closures ? (closures.to.endsWith('-12-31') ? `In ${year}` : `In ${year} so far`) : ''
  const figures = f
    ? `<p>${period}, ${f.incorporated.toLocaleString('en-GB')} building companies started in ${e(placeName)} and ${f.dissolved.toLocaleString('en-GB')} closed. ${f.insolvent.toLocaleString('en-GB')} ${f.insolvent === 1 ? 'is' : 'are'} in insolvency now. A closed company isn’t always one that failed.</p>`
    : ''
  const links = [
    '<li><a class="link" href="/research/trade-closures">Building company closures, town by town</a></li>',
    AREA_TOWNS.includes(slug) ? '<li><a class="link" href="/research/high-wycombe-trades">Every building company in High Wycombe and south Bucks</a></li>' : '',
  ].join('')
  return `<div class="stack gap-2 tier-block">
            <h3 id="research-title" class="h3">Hobwell research on ${e(placeName)}</h3>
            ${figures}
            <ul class="link-list">${links}</ul>
          </div>`
}

/** Doorstep warnings for these districts in the last 14 days (lib/doorstep.ts), or a quiet way to report one. */
function doorstepPart(placeName: string, districts: readonly string[], warnings: Warning[]) {
  const link = `/doorstep${districts[0] ? `?area=${encodeURIComponent(districts[0])}` : ''}`
  if (!warnings.length) return `<p class="small">Pushy caller at the door in ${e(placeName)}? <a class="link" href="${link}">Report it anonymously</a></p>`
  return `
          <div class="card card--warn stack gap-2" role="region" aria-labelledby="doorstep-title">
            <h3 id="doorstep-title" class="h3">Doorstep warnings near ${e(placeName)}</h3>
            <ul class="ticks">${warnings.slice(0, 3).map(w => `<li>${e(w.text)}</li>`).join('')}</ul>
            <p>Don’t agree to anything on the day, and never pay cash up front. <a class="link" href="/check">Check the company</a> or <a class="link" href="${link}">report a caller</a>.</p>
          </div>`
}

/** Home projects given planning permission in the last 90 days (lib/planning.ts). Counts only, never addresses. */
function planningPart(placeName: string, s: PlanningSummary | null) {
  if (!s || s.total < 3) return ''
  const busiest = s.byDistrict.slice(0, 3).map(d => `${e(d.district)} (${d.count})`).join(', ')
  const rows = s.byKind.slice(0, 6).map(k => `<tr><th scope="row">${e(k.kind)}</th><td class="num-cell">${k.count}</td></tr>`).join('')
  return section('planning-title', `Planning approved in ${e(placeName)}`, `
          <div class="split-2"><div class="stack gap-3"><p>${count(s.total, 'home project', 'home projects')} in ${e(placeName)} got planning permission in the last 90 days, most in ${busiest}. Counted from council planning registers through UK PlanIt. Addresses are never shown.</p>
          </div>
          <div class="table-wrap"><table class="data-table"><caption class="sr-only">Home projects approved in the last 90 days, by kind</caption><thead><tr><th scope="col">Project</th><th scope="col" class="num-cell">Approved</th></tr></thead><tbody>${rows}</tbody></table></div></div>
          <p>Got yours approved? Get at least 3 written, itemised quotes for the approved plans, and check each company. Agree stage payments rather than a large deposit, and make sure building regulations sign-off is included.</p>
          <div><a class="btn btn-secondary" href="/brief?service=${encodeURIComponent('Building & extensions')}&amp;utm_source=town-planning">Get quotes for your project</a></div>`, { wide: true })
}

// ---- /<town> ----

export async function townPage(town: Town) {
  const districts = town.districts.map(d => d.code)
  const [listedHere, companies, warnings, planning, closures] = await Promise.all([
    openTradesIn(districts).catch(() => [] as OpenTrade[]),
    localCompanies(town).catch(() => [] as LocalCompany[]),
    warningsFor(districts).catch(() => [] as Warning[]),
    planningSummary(districts, new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10)).catch(() => null),
    // Hobwell's own local figures (/research/trade-closures). Never waits on Companies House: after 1.5s the page
    // shows only the link, and the report keeps warming for the next visitor.
    Promise.race([closuresReport().catch(() => null), new Promise<null>(resolve => setTimeout(() => resolve(null), 1500))]),
  ])
  const path = `/${town.slug}`
  const place: BriefPlace = { postcode: (town.districts[1] ?? town.districts[0])?.code ?? 'HP13', area: town.name, districts, postcodeAreas: [] }
  const name = e(town.name)

  const tradeRows = TOWN_TRADES.map(t => {
    const prices = pricesFor(t.group)
    const from = prices.length ? Math.min(...prices.map(p => p.low)) : null
    const listed = listedHere.filter(x => x.services.includes(t.service)).length
    const codes = new Set(sicForTrade(t.slug))
    const registered = companies.filter(c => c.sic.some(code => codes.has(code))).length
    const notes = [from ? `typical jobs from ${pounds(from)}` : '', listed ? `${listed} with a Hobwell record` : '', registered ? `${registered} registered companies` : ''].filter(Boolean).join(' · ')
    return `<li><a class="link" href="/${t.slug}/${town.slug}">${e(t.plural)} in ${name}</a>${notes ? `<span class="row-note">${notes.charAt(0).toUpperCase() + notes.slice(1)}</span>` : ''}</li>`
  }).join('')

  const sorted = [...companies].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 12)
  const companyPart = sorted.length
    ? `<p>${count(companies.length, 'building or trade company is', 'building and trade companies are')} registered in ${name} and have traded for at least 2 years. The first 12, A to Z: open any to see its check.</p>
          <ul class="company-list cols-3">${sorted.map(c => `<li><a class="link" href="/check/${encodeURIComponent(c.number)}">${e(niceName(c.name))}</a><span class="row-note">${e(c.district)}${c.incorporated ? ` · since ${e(c.incorporated.slice(0, 4))}` : ''}</span></li>`).join('')}</ul>
          ${CURATED_TOWNS.some(t => t.slug === town.slug) ? `<p><a class="link" href="/check/companies#town-${e(town.slug)}">See all ${e(name)} companies, A to Z</a></p>` : ''}
          <p class="small">From Companies House. Being listed here isn’t a recommendation, and nobody pays to appear.</p>`
    : `<p>Check any company before you hire: whether it’s trading, files on time, and any warning signs.</p>`

  const areaRows = town.districts.map(d => `<div><dt>${e(d.code)}</dt><dd>${e(d.places)}</dd></div>`).join('')
  const nearby = town.nearby.map(slug => townBySlug(slug)).filter((t): t is Town => Boolean(t))

  const body = `
    ${hero(`${name}, ${e(town.county)}`, `Builders and trades in ${name}`, `Describe the job and get up to 3 quotes from local trades whose ID and insurance Hobwell has checked. Or check any company’s official record before you pay.`, jobForm(place, null),
      `${townPhoto(town.slug)}<div class="card stack gap-2"><p class="h3" id="areas-title">Areas covered</p><dl class="rows" aria-labelledby="areas-title">${areaRows}</dl></div>`)}
    ${checkSection(town.name)}
    ${section('trades-title', `Trades in ${name}`, `<ul class="link-list cols-2">${tradeRows}</ul>`, { tint: true, wide: true })}
    ${section('local-title', `Building and trade companies in ${name}`, `${companyPart}${researchPart(town.slug, town.name, closures)}${doorstepPart(town.name, districts, warnings)}`, { wide: true })}
    ${planningPart(town.name, planning)}
    ${section('find-title', `Finding a good builder in ${name}`, `
          <ol class="steps-list">
            <li>Ask neighbours who’ve had similar work done who they used, and look at the work.</li>
            <li>Get at least 3 written quotes for the same job.</li>
            <li>Check each company’s official record before you choose.</li>
            <li>Ask to see their insurance, and any registration the work needs.</li>
            <li>Pay in stages as the work is done, not a large deposit up front.</li>
          </ol>
          <p class="small">From the advice of ${ext('https://www.trustmark.org.uk/', 'TrustMark')} and ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice')}.</p>`, { tint: true })}
    ${howItWorks('trades')}
    ${joinBand('tradesperson', town.name)}
    ${nearby.length ? section('near-title', 'Nearby towns', `<ul class="link-list inline-links">${nearby.map(t => `<li><a class="link" href="/${t.slug}">${e(t.name)}</a></li>`).join('')}</ul>`, { level: 'h3' }) : ''}`

  return shellPage({
    title: `Find and check a builder in ${town.name} | Hobwell`,
    description: `Get up to 3 free quotes from checked ${town.name} trades, or check any local company’s official record before you pay.`,
    path,
    // Unchanged rule: a town hub is indexed once enough checked businesses cover it (lib/locations.ts).
    robots: listedHere.length < INDEX_MIN_LISTED ? 'noindex' : undefined,
    crumbs: [{ label: 'Home', href: '/' }, { label: town.name }],
    jsonLd: [
      breadcrumbLd([{ name: 'Home', path: '/' }, { name: town.name, path }]),
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `Checked trades in ${town.name}`,
        serviceType: 'Home improvement and repair',
        url: `${ORIGIN}${path}`,
        provider: hobwellOrg,
        areaServed: [{ '@type': 'City', name: town.name, containedInPlace: { '@type': 'AdministrativeArea', name: town.county } }, ...town.districts.map(d => postcodePlace(d.code, `${d.code}: ${d.places}`))],
        hasOfferCatalog: { '@type': 'OfferCatalog', name: `Trades in ${town.name}`, itemListElement: TOWN_TRADES.map(t => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${t.plural} in ${town.name}`, serviceType: t.service, url: `${ORIGIN}/${t.slug}/${town.slug}` } })) },
      },
    ],
    body,
    scripts: `<script src="/hobwell/suggest.js" defer></script>`,
  })
}

// ---- /<trade>/<location> ----

/** Registered companies for this trade in a curated town, longest trading first, those with a Hobwell record first. */
async function registeredCompanies(location: Location, trade: TownTrade, listed: OpenTrade[]) {
  const town = (await curatedTowns().catch(() => CURATED_TOWNS)).find(t => t.slug === location.slug)
  const codes = sicForTrade(trade.slug)
  if (!town || !codes.length) return ''
  const twoYearsAgo = new Date(Date.now() - 2 * 365.25 * 86_400_000).toISOString().slice(0, 10)
  const found = await localCompanies(town).catch(() => [] as LocalCompany[])
  const records = new Map(listed.filter(t => t.companyNumber).map(t => [t.companyNumber as string, t.id]))
  const companies = found
    .filter(c => c.sic.some(code => codes.includes(code)) && c.incorporated && c.incorporated <= twoYearsAgo)
    .sort((a, b) => Number(records.has(b.number)) - Number(records.has(a.number)) || (a.incorporated ?? '9999').localeCompare(b.incorporated ?? '9999'))
    .slice(0, 12)
  if (!companies.length) return ''
  const items = companies.map(c => {
    const record = records.get(c.number)
    const status = record ? '<span class="badge is-clear">Checked on Hobwell</span>' : `<span class="row-note">Not checked by Hobwell yet · <a class="link" href="/business?claim=${encodeURIComponent(c.number)}&amp;utm_source=town&amp;utm_medium=register">Your company? Get checked free<span class="sr-only">: ${e(niceName(c.name))}</span></a></span>`
    return `<li><a class="link" href="${record ? `/r/${encodeURIComponent(record)}` : `/check/${encodeURIComponent(c.number)}`}">${e(niceName(c.name))}</a><span class="row-note">Trading since ${e((c.incorporated ?? '').slice(0, 4))} · company ${e(c.number)}</span>${status}</li>`
  }).join('')
  return `<h3 class="h3">Registered companies to check</h3>
          <ul class="company-list">${items}</ul>
          <p class="small">Active companies from Companies House, trading 2 years or more. Those checked on Hobwell come first, then the longest trading. “Checked on Hobwell” means their ID and insurance have been confirmed. Being shown here isn’t a recommendation.</p>`
}

function guidePart(guide: LocalGuide) {
  const parts = guide.sections.map(s => `
          <div class="stack gap-2">
            <h3 class="h3">${e(s.heading)}</h3>
            ${s.paragraphs.map(p => `<p>${e(p)}</p>`).join('')}
            ${s.points?.length ? `<ul class="ticks ticks--done">${s.points.map(p => `<li>${e(p)}</li>`).join('')}</ul>` : ''}
            ${s.links?.length ? `<ul class="link-list">${s.links.map(l => `<li>${anyLink(l.href, l.label)}</li>`).join('')}</ul>` : ''}
          </div>`).join('')
  return section('guide-title', e(guide.heading), `<p class="lead">${e(guide.intro)}</p>${parts}`)
}

function urgentPart(trade: TownTrade, placeName: string) {
  const u = URGENT[trade.slug]
  if (!u) return ''
  return `
    <section class="section section--short" aria-labelledby="urgent-title">
      <div class="container grid">
        <div class="span-8 card card--warn stack gap-3">
          <h2 id="urgent-title" class="h2">Need ${e(withArticle(trade.singular))} in ${e(placeName)} urgently?</h2>
          <p>${e(u.waitOrNot)}</p>
          <h3 class="h3">Do this first</h3>
          <ol class="steps-list">${u.steps.map(s => `<li>${e(s)}</li>`).join('')}</ol>
          <p>Out-of-hours visits cost more. Before anyone comes, ask for the call-out fee, the hourly rate and any minimum charge.</p>
          <p class="small">Source: ${ext(u.source[0], u.source[1])}</p>
        </div>
      </div>
    </section>`
}

export async function tradePlacePage(location: Location, trade: TownTrade) {
  const guide = localGuideFor(trade.slug, location.slug)
  const [all, activity, demand, starters] = await Promise.all([
    allListed(),
    activityOrEmpty(trade.service, location),
    unmatchedDemand().catch(() => [] as Demand[]),
    standardBriefs().then(list => list.filter(s => s.service === trade.service)).catch(() => []),
  ])
  const listed = listedIn(all, location, trade.service).sort((a, b) => b.trackRecord.wentAhead - a.trackRecord.wentAhead || a.businessName.localeCompare(b.businessName))
  const registered = await registeredCompanies(location, trade, all).catch(() => '')
  const waiting = demand.filter(d => d.service === trade.service && covers(location, d.outward)).reduce((sum, d) => sum + d.count, 0)
  const path = `/${trade.slug}/${location.slug}`
  const parent = location.parent ? locationBySlug(location.parent) : undefined
  const tradeWord = trade.plural.toLowerCase()
  const name = e(location.name)
  const prices = pricesFor(trade.group)
  const info = TRADE_CHECKS[trade.slug] ?? { heading: `How to check ${withArticle(trade.singular)}`, points: ['Ask for proof of insurance, and check their company record.'], ask: ['Are you insured for this work?'], answer: 'Ask for proof of insurance, and check their company record.' }
  const codes = location.districts.map(d => d.code)
  const place: BriefPlace = { postcode: (location.districts[1] ?? location.districts[0])?.code ?? `${location.postcodeAreas[0] ?? 'HP'}1`, area: location.name, districts: codes, postcodeAreas: location.postcodeAreas }
  const label = location.kind === 'town' ? `${name}, ${e(location.within)}` : `${name} · ${e(coverageLine(location))}`
  const quotes = activity.quotes
  const range = prices.length ? [Math.min(...prices.map(p => p.low)), Math.max(...prices.map(p => p.high))] : null

  // The town's own photo only where this page is about that exact town; never a nearby town's (F-068, F-072).
  const checksAside = `
          ${townPhoto(location.slug)}
          <div class="card stack gap-2">
            <p class="h3">Hobwell checks every ${e(trade.singular)} before they quote</p>
            <ul class="ticks ticks--done">${[CREDENTIALS.identity.label, CREDENTIALS.insurance.label, ...(trade.extraCheck ? [trade.extraCheck] : [])].map(l => `<li>${e(l)}</li>`).join('')}</ul>
            <a class="link link-block" href="${regsCheckerHref(REGS_JOB[trade.slug])}">Does your job need building regulations approval?</a>
          </div>
          ${starters.length ? `<div class="stack gap-2"><p class="h3">Or start from a common job</p><ul class="link-list">${starters.map(s => `<li><a class="link" href="/brief?start=${encodeURIComponent(s.slug)}">${e(s.title)}</a><span class="row-note">${pounds(s.range[0])} to ${pounds(s.range[1])}</span></li>`).join('')}</ul></div>` : ''}`

  const pricesPart = prices.length
    ? section('prices-title', `What ${e(trade.singular)} jobs typically cost`, `
          ${quotes ? `<p class="notice is-clear">On Hobwell in ${name}, a typical ${e(trade.singular)} quote is <strong>${pounds(quotes.median)}</strong>. The middle half ran from ${pounds(quotes.low)} to ${pounds(quotes.high)} (${quotes.count} quotes, last 12 months).</p>` : ''}
          <div class="table-wrap"><table class="data-table">
            <caption class="sr-only">Typical UK prices for common ${e(trade.singular)} jobs</caption>
            <thead><tr><th scope="col">Job (single visit, standard parts)</th><th scope="col" class="num-cell">Typical UK price</th></tr></thead>
            <tbody>${prices.map(p => `<tr><th scope="row"><a class="link" href="/cost/${jobSlug(p.job)}">${e(p.job)}</a></th><td class="num-cell">${pounds(p.low)} to ${pounds(p.high)}</td></tr>`).join('')}</tbody>
          </table></div>
          <p class="small">From Hobwell’s UK price guide. ${e(REGION_PRICE_NOTE[location.region])} Evenings, weekends and emergencies usually cost more.${trade.slug === 'gardeners' ? '' : ` Official figures: home repair and maintenance prices ${COST_TREND.housingRepairChange > 0 ? `rose ${COST_TREND.housingRepairChange}%` : COST_TREND.housingRepairChange < 0 ? `fell ${Math.abs(COST_TREND.housingRepairChange)}%` : 'didn’t change'} in the year to ${e(COST_TREND.period)} (${ext(COST_TREND.source, 'Office for National Statistics')}).`}</p>
          <ul class="link-list inline-links"><li><a class="link" href="/tools/quote-analyser">Already got a quote? Check it’s fair</a></li><li><a class="link" href="/cost">Prices for every job</a></li></ul>`, { tint: true })
    : ''

  const stats = [
    listed.length ? `<div><dt>Checked ${e(listed.length === 1 ? trade.singular : tradeWord)} with a Hobwell record</dt><dd>${listed.length}</dd></div>` : '',
    activity.posted ? `<div><dt>Jobs posted in the last 12 months</dt><dd>${activity.posted}</dd></div>` : '',
    activity.wentAhead ? `<div><dt>Jobs customers say went ahead</dt><dd>${activity.wentAhead}</dd></div>` : '',
  ].filter(Boolean).join('')
  const byDistrict = activity.byDistrict.slice(0, 8).map(d => `<div><dt>${e(d.code)}</dt><dd>${count(d.count, 'job', 'jobs')}</dd></div>`).join('')
  const localPart = section('local-title', `${e(trade.plural)} around ${name}`, `
          ${listed.length
            ? `<ul class="tool-list">${listed.slice(0, 12).map(t => listedItem(t, location)).join('')}</ul><p class="small">Ordered by how many Hobwell jobs went ahead, then by name. Nobody can pay to appear here, and every job is matched by the same fixed rules.</p>`
            : `<p>No ${e(tradeWord)} in ${name} have a public Hobwell record yet. Your job still goes to checked ${e(tradeWord)} who cover your postcode.</p>`}
          ${waiting ? `<p class="notice is-ask">${count(waiting, 'homeowner', 'homeowners')} in ${name} ${waiting === 1 ? 'is' : 'are'} waiting for ${e(withArticle(trade.singular))} right now. <a class="link" href="/jobs-waiting">See jobs waiting</a></p>` : ''}
          ${stats ? `<dl class="rows">${stats}</dl>` : ''}
          ${byDistrict ? `<h3 class="h3">Where jobs were posted</h3><dl class="rows">${byDistrict}</dl><p class="small">Counted from real Hobwell jobs and quotes. What customers wrote and where they live are never shown.</p>` : ''}
          ${registered}`)

  const faqs: [string, string][] = [
    [
      `How much does ${withArticle(trade.singular)} cost in ${location.name}?`,
      quotes
        ? `On Hobwell, the middle half of ${trade.singular} quotes in ${location.name} over the last 12 months ran from ${pounds(quotes.low)} to ${pounds(quotes.high)}, with a typical quote of ${pounds(quotes.median)}, across ${quotes.count} quotes.`
        : range
          ? `Common single-visit jobs typically cost ${pounds(range[0])} to ${pounds(range[1])} across the UK, with standard parts. ${REGION_PRICE_NOTE[location.region]} Evenings, weekends and emergencies usually cost more.`
          : `Prices depend on the job. Describe it and up to 3 checked ${tradeWord} will quote.`,
    ],
    [`How do I check ${withArticle(trade.singular)} in ${location.name}?`, info.answer],
    ...(guide?.faqs ?? []),
    ...(URGENT[trade.slug] ? [[`What should I do in ${withArticle(trade.singular)} emergency?`, `${URGENT[trade.slug].steps[0]} ${URGENT[trade.slug].waitOrNot}`] as [string, string]] : []),
    ['Does it cost anything to get quotes through Hobwell?', 'No. Describing your job is free, and nothing is booked until you choose a quote. The business you choose pays Hobwell one fixed fee.'],
  ]
  const seen = new Set<string>()
  const uniqueFaqs = faqs.filter(([q]) => !seen.has(q.toLowerCase()) && Boolean(seen.add(q.toLowerCase())))

  const areaLinks = location.kind === 'county'
    ? location.children.map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l)).map(l => `<li><a class="link" href="/${trade.slug}/${l.slug}">${e(l.name)}</a></li>`)
    : location.kind === 'city'
      ? location.postcodeAreas.map(a => `<li>${e(a)} postcode area</li>`)
      : location.districts.map(d => `<li>${e(d.code)}<span class="row-note">${e(d.places)}</span></li>`)
  const nearby = [...new Set([...(location.parent ? [location.parent] : []), ...location.nearby])].map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l))
  const linkGroup = (heading: string, items: string[]) => (items.length ? `<div class="stack gap-1"><h3 class="h3">${heading}</h3><ul class="link-list inline-links">${items.join('')}</ul></div>` : '')
  const explore = `
    <nav class="section section--short" aria-label="Areas and related pages">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          ${linkGroup(location.kind === 'county' ? `Towns in ${name}` : `Areas covered in ${name}`, areaLinks)}
          ${linkGroup(`Other trades in ${name}`, TOWN_TRADES.filter(t => t.slug !== trade.slug).map(t => `<li><a class="link" href="/${t.slug}/${location.slug}">${e(t.plural)}</a></li>`))}
          ${linkGroup(`${e(trade.plural)} nearby`, nearby.map(n => `<li><a class="link" href="/${trade.slug}/${n.slug}">${e(n.name)}</a></li>`))}
          ${townBySlug(location.slug) ? `<a class="link link-block" href="/${location.slug}">Everything about hiring in ${name}</a>` : ''}
        </div>
      </div>
    </nav>`

  const body = `
    ${hero(label, `${e(trade.plural)} in ${name}`, `Describe the job and get up to 3 quotes from ${e(tradeWord)} who cover ${name}, each with their ID and insurance checked by Hobwell. Free, and nothing is booked until you choose.`, jobForm(place, briefTrade(trade)), checksAside)}
    ${checkSection(location.name)}
    ${section('trade-check-title', e(info.heading), `
          <ul class="ticks ticks--done">${info.points.map(p => `<li>${p}</li>`).join('')}</ul>
          <h3 class="h3">Ask before you hire</h3>
          <ul class="ticks">${info.ask.map(q => `<li>${e(q)}</li>`).join('')}</ul>`, { tint: true })}
    ${pricesPart}
    ${guide ? guidePart(guide) : ''}
    ${urgentPart(trade, location.name)}
    ${localPart}
    ${howItWorks(tradeWord)}
    ${faqSection('questions-title', `Questions about ${e(tradeWord)} in ${name}`, uniqueFaqs)}
    ${explore}
    ${joinBand(trade.singular, location.name)}`

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: trade.plural, path: `/${trade.slug}` },
    ...(parent ? [{ name: parent.name, path: `/${trade.slug}/${parent.slug}` }] : []),
    { name: location.name, path },
  ]
  return shellPage({
    title: `${trade.plural} in ${location.name}: checked local quotes | Hobwell`,
    description: guide?.description ?? `${trade.plural} in ${location.name}: up to 3 free quotes, ID and insurance checked. How to check them, typical prices and urgent help.`,
    path,
    // Unchanged rule (lib/locations.ts): counties always; towns and cities once enough checked businesses are listed;
    // a page with a local guide always.
    robots: !guide && !isIndexable(location, listed.length) ? 'noindex' : undefined,
    image: shareImage(ORIGIN, 'trade', trade.slug, location.slug),
    crumbs: crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.name } : { label: c.name, href: c.path })),
    jsonLd: [
      breadcrumbLd(crumbs),
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `${trade.plural} in ${location.name}`,
        serviceType: trade.service,
        description: `Up to 3 quotes from ${tradeWord} in ${location.name} whose ID and insurance Hobwell has checked. Free for homeowners.`,
        url: `${ORIGIN}${path}`,
        provider: hobwellOrg,
        areaServed: [
          location.kind === 'county'
            ? { '@type': 'AdministrativeArea', name: location.name, containedInPlace: { '@type': 'Country', name: 'United Kingdom' } }
            : { '@type': 'City', name: location.name, containedInPlace: { '@type': 'AdministrativeArea', name: location.within } },
          ...location.districts.map(d => postcodePlace(d.code, `${d.code}: ${d.places}`)),
          ...location.postcodeAreas.map(a => postcodePlace(a, `${a} postcode area`)),
        ],
        audience: { '@type': 'Audience', audienceType: 'Homeowners and tenants' },
      },
      faqLd(uniqueFaqs),
    ],
    body,
    scripts: `<script src="/hobwell/suggest.js" defer></script>`,
  })
}

// ---- /<trade> ----

export async function tradeHubPage(trade: TownTrade) {
  const [all, starters] = await Promise.all([allListed(), standardBriefs().then(list => list.filter(s => s.service === trade.service)).catch(() => [])])
  const path = `/${trade.slug}`
  const offering = all.filter(t => t.services.includes(trade.service))
  const note = (l: Location) => {
    const n = listedIn(offering, l).length
    return n ? `<span class="row-note">${n} with a Hobwell record</span>` : ''
  }
  const row = (l: Location) => `<li><a class="link" href="${path}/${l.slug}">${e(l.name)}</a>${note(l)}</li>`
  const counties = LOCATIONS.filter(l => l.kind === 'county')
  const cities = LOCATIONS.filter(l => l.kind === 'city')
  const tradeWord = trade.plural.toLowerCase()
  const info = TRADE_CHECKS[trade.slug]

  const aside = `
          <div class="card stack gap-2">
            <p class="h3">Hobwell checks every ${e(trade.singular)} before they quote</p>
            <ul class="ticks ticks--done">${[CREDENTIALS.identity.label, CREDENTIALS.insurance.label, ...(trade.extraCheck ? [trade.extraCheck] : [])].map(l => `<li>${e(l)}</li>`).join('')}</ul>
          </div>
          ${starters.length ? `<div class="stack gap-2"><p class="h3">Or start from a common job</p><ul class="link-list">${starters.map(s => `<li><a class="link" href="/brief?start=${encodeURIComponent(s.slug)}">${e(s.title)}</a><span class="row-note">${pounds(s.range[0])} to ${pounds(s.range[1])}</span></li>`).join('')}</ul></div>` : ''}`

  const countyBlocks = counties.map(c => {
    const towns = c.children.map(slug => locationBySlug(slug)).filter((l): l is Location => Boolean(l))
    return `<div class="stack gap-1"><h3 class="h3"><a class="link link-block" href="${path}/${c.slug}">${e(trade.plural)} in ${e(c.name)}</a></h3>${note(c)}<ul class="link-list">${towns.map(row).join('')}</ul></div>`
  }).join('')

  const body = `
    ${hero('Across the UK', `Checked ${e(tradeWord)} near you`, `Describe the job and add your postcode. Up to 3 ${e(tradeWord)} who cover it will quote, each with their ID and insurance checked by Hobwell. Free, wherever you are.`, jobForm({ postcode: 'HP13', area: '', districts: [], postcodeAreas: [] }, briefTrade(trade)), aside)}
    ${checkSection('your area')}
    ${info ? section('trade-check-title', e(info.heading), `<ul class="ticks ticks--done">${info.points.map(p => `<li>${p}</li>`).join('')}</ul><h3 class="h3">Ask before you hire</h3><ul class="ticks">${info.ask.map(q => `<li>${e(q)}</li>`).join('')}</ul>`, { tint: true }) : ''}
    ${section('regions-title', `Find ${e(tradeWord)} by county and town`, countyBlocks)}
    ${cities.length ? section('cities-title', 'Major cities', `<ul class="link-list">${cities.map(row).join('')}</ul>`, { tint: true }) : ''}
    ${howItWorks(tradeWord)}
    ${joinBand(trade.singular, null)}`

  return shellPage({
    title: `${trade.plural} near you: checked local quotes | Hobwell`,
    description: `Find checked ${tradeWord} by county, town and city. Up to 3 local quotes from ${tradeWord} with ID and insurance checked, free.`,
    path,
    image: shareImage(ORIGIN, 'trade', trade.slug),
    crumbs: [{ label: 'Home', href: '/' }, { label: trade.plural }],
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: trade.plural, path }])],
    body,
    scripts: `<script src="/hobwell/suggest.js" defer></script>`,
  })
}
