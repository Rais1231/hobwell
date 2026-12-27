import 'server-only'
import { quoteJobs } from '@/lib/quote-check'
import { escapeHtml } from '@/lib/page-template'
import { CURATED_TOWNS } from '@/lib/towns'
import { curatedTowns } from '@/lib/check/coverage'
import { localCompanies } from './local-companies'
import { publishedGuides } from '@/lib/cms'
import { standardBriefs } from '@/lib/standard-briefs'
import { nationalPageForSic, placeForDistrict, servicesForSic, tradesForSic } from './local-links'
import { niceName, type PublicReport } from './public-report'

// The "About this company" section on indexed /check pages: what the company does in plain English, how long
// it has traded, its filing habits, cost guidance for its trade, and what to do next. Built from the company's
// own register entry, so each page says something specific about that company rather than repeating a template.

// Plain-English descriptions of the curated SIC codes (lib/check/local-companies.ts).
const SIC_PLAIN: Record<string, { what: string; kind: 'trade' | 'accounting' | 'web' }> = {
  '41201': { what: 'building work on commercial buildings', kind: 'trade' },
  '41202': { what: 'building work on homes', kind: 'trade' },
  '43110': { what: 'demolition', kind: 'trade' },
  '43120': { what: 'site preparation and groundwork', kind: 'trade' },
  '43210': { what: 'electrical installation', kind: 'trade' },
  '43220': { what: 'plumbing, heating and air conditioning', kind: 'trade' },
  '43290': { what: 'building installation work, such as insulation', kind: 'trade' },
  '43310': { what: 'plastering', kind: 'trade' },
  '43320': { what: 'joinery and carpentry', kind: 'trade' },
  '43330': { what: 'floor and wall tiling and covering', kind: 'trade' },
  '43341': { what: 'painting', kind: 'trade' },
  '43342': { what: 'glazing', kind: 'trade' },
  '43390': { what: 'building finishing work', kind: 'trade' },
  '43910': { what: 'roofing', kind: 'trade' },
  '43991': { what: 'scaffolding', kind: 'trade' },
  '43999': { what: 'specialist building work', kind: 'trade' },
  '81210': { what: 'general cleaning of buildings', kind: 'trade' },
  '81222': { what: 'specialist cleaning, such as windows, roofs and driveways', kind: 'trade' },
  '81300': { what: 'landscaping and garden work', kind: 'trade' },
  '69201': { what: 'accounting and auditing', kind: 'accounting' },
  '69202': { what: 'bookkeeping', kind: 'accounting' },
  '69203': { what: 'tax consultancy', kind: 'accounting' },
  '62012': { what: 'software and website development', kind: 'web' },
  '62020': { what: 'IT consultancy', kind: 'web' },
  '62090': { what: 'IT services', kind: 'web' },
  '63110': { what: 'data processing and web hosting', kind: 'web' },
  '63120': { what: 'running web portals', kind: 'web' },
  '74100': { what: 'design work, such as graphic and web design', kind: 'web' },
}

// Which price ranges from the quote checker match a trade. Only where the jobs genuinely fit.
const PRICE_TRADES: Record<string, string[]> = {
  '43210': ['electrical'],
  '43220': ['plumbing', 'heating'],
  '43320': ['handyman'],
  '43342': ['glazing'],
  '43910': ['roofing', 'outside'],
  '81300': ['outside'],
}

type PriceRow = { job: string; low: number; high: number; trade: string }

/** The quote checker's price ranges, from the one shared file both pages use. */
async function priceRows(): Promise<PriceRow[]> {
  return (await quoteJobs()).map(j => ({ job: j.name, low: j.low, high: j.high, trade: j.trade }))
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthYear = (iso: string) => {
  const [y, m] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}
const yearsSince = (iso: string) => Math.floor((Date.now() - new Date(`${iso}T00:00:00Z`).getTime()) / (365.25 * 86_400_000))
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]'
const quiet = 'inline-flex w-fit items-center gap-2 rounded-full border border-[#DDE2D5] px-5 py-3 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]'

const GUIDANCE: Record<'accounting' | 'web', { title: string; points: string[] }> = {
  accounting: {
    title: 'Before you agree a fee with an accountant',
    points: [
      'Ask for a fixed fee in writing, and what it covers: year-end accounts, a tax return, payroll or VAT returns.',
      'Check they’re a member of a professional body, such as ICAEW, ACCA, AAT or CIOT, and supervised for anti-money laundering.',
      'Ask what happens if HMRC opens an enquiry, and whether fee protection insurance is included.',
    ],
  },
  web: {
    title: 'Before you agree a price for a website or software',
    points: [
      'Ask for a written scope with fixed milestones, and what each payment releases.',
      'Agree in writing that you own the code, content and domain name once you’ve paid.',
      'Ask what hosting, updates and support cost each month after launch, and how you can leave.',
    ],
  },
}

/** The section's HTML. Every value from the register is escaped. */
export async function companyContextHtml(r: PublicReport) {
  const name = escapeHtml(niceName(r.name))
  const primary = r.sic.map(code => ({ code, ...SIC_PLAIN[code] })).find(s => s.what)
  const kind = primary?.kind ?? 'trade'
  const area = r.sheet.office ? ` based in ${escapeHtml(r.sheet.office)}` : ''

  const sentences = [`${name} is a limited company${area}${primary ? `${area ? ',' : ''} whose registered business is ${escapeHtml(primary.what)} (SIC ${escapeHtml(primary.code)})` : ''}.`]
  if (r.sheet.incorporated) {
    const years = yearsSince(r.sheet.incorporated)
    sentences.push(`It was incorporated in ${escapeHtml(monthYear(r.sheet.incorporated))}, ${years < 1 ? 'less than a year ago' : `${years} year${years === 1 ? '' : 's'} ago`}.`)
  }
  sentences.push(`Companies House lists it as ${escapeHtml(r.status.toLowerCase())}${r.sheet.directors ? `, with ${r.sheet.directors} current director${r.sheet.directors === 1 ? '' : 's'}` : ''}.`)
  if (r.record.typicalDays !== null && r.record.years.length >= 2) {
    const months = Math.max(1, Math.round(r.record.typicalDays / 30.4))
    const limit = Math.round(r.record.usualLimitDays / 30.4)
    sentences.push(`Over its last ${r.record.years.length} years of accounts, it usually filed about ${months} month${months === 1 ? '' : 's'} after its year end, against the usual ${limit}-month deadline.`)
  }

  let guidance = ''
  const priceTrades = primary ? PRICE_TRADES[primary.code] : undefined
  if (kind === 'trade' && priceTrades) {
    const rows = (await priceRows()).filter(row => priceTrades.includes(row.trade))
    if (rows.length) {
      guidance = `
            <h3 class="mt-6 text-base font-normal tracking-tight">Typical UK prices for ${escapeHtml(primary!.what)}</h3>
            <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]">
              ${rows.map(row => `<li class="flex items-baseline justify-between gap-4 py-2.5 text-[15px]"><span>${escapeHtml(row.job)}</span><span class="shrink-0 tabular-nums text-[#263E34]">£${row.low.toLocaleString('en-GB')}–£${row.high.toLocaleString('en-GB')}</span></li>`).join('')}
            </ul>
            <p class="mt-2 text-sm text-[#4E5B4C]">Single visit, standard parts, from published UK trade price guides. Prices in your area can differ. Got a quote already? <a href="/tools#tool-quote" class="${link}">Check if it’s fair</a>.</p>`
    }
  }
  if (!guidance && kind !== 'trade') {
    const g = GUIDANCE[kind]
    guidance = `
            <h3 class="mt-6 text-base font-normal tracking-tight">${escapeHtml(g.title)}</h3>
            <ul class="mt-3 flex flex-col gap-2 text-[15px] leading-relaxed">${g.points.map(point => `<li class="flex items-start gap-3"><span aria-hidden="true" class="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#929E73]"></span><span>${escapeHtml(point)}</span></li>`).join('')}</ul>`
  }
  if (!guidance) {
    guidance = `
            <p class="mt-6 text-[15px] leading-relaxed text-[#4E5B4C]">Prices for ${escapeHtml(primary?.what ?? 'this kind of work')} depend on the size of the job and the materials. The surest way to know a fair price is to compare a few written, itemised quotes.</p>`
  }

  const claim = r.hobwellRecord
    ? `<a href="/r/${encodeURIComponent(r.hobwellRecord)}" class="${quiet}">See its Hobwell record</a>`
    : `<a href="/sign-up?as=trade&amp;claim=${encodeURIComponent(r.number)}" class="${quiet}">Is this your company? Claim this profile</a>`
  const correction = `<a href="mailto:hello@hobwell.co.uk?subject=${encodeURIComponent(`Correction request: company ${r.number}`)}" class="${link} text-sm">Request a correction</a>`

  // Where to compare this kind of work locally (lib/check/local-links.ts), from the register's SIC codes and district.
  const place = placeForDistrict(r.outward)
  const local = [
    ...tradesForSic(r.sic).map(t => (place ? { href: `/${t.slug}/${place.slug}`, label: `${t.plural} in ${place.name}` } : { href: `/${t.slug}`, label: t.plural })),
    ...(nationalPageForSic(r.sic) ? [nationalPageForSic(r.sic)!] : []),
    ...(place?.kind === 'town' ? [{ href: `/${place.slug}`, label: `Local guide to ${place.name}` }] : []),
  ]
  // Other active companies doing the same registered work in the same postcode district (curated towns only, from
  // the cached register search in lib/check/local-companies.ts), longest trading first.
  const town = r.outward ? (await curatedTowns().catch(() => CURATED_TOWNS)).find(t => t.districts.some(d => d.code === r.outward)) : undefined
  const similar = town
    ? (await localCompanies(town).catch(() => []))
        .filter(c => c.number !== r.number && c.sic.some(code => r.sic.includes(code)) && c.number)
        .filter(c => r.outward && c.district === r.outward)
        .sort((a, b) => (a.incorporated ?? '9999').localeCompare(b.incorporated ?? '9999'))
        .slice(0, 5)
    : []
  const similarHtml = similar.length
    ? `
            <nav aria-label="Similar companies nearby" class="mt-6 border-t border-[#DDE2D5] pt-4">
              <p class="text-sm text-[#4E5B4C]">Other active companies doing ${escapeHtml(primary?.what ?? 'this work')} in ${escapeHtml(r.outward ?? '')}</p>
              <ul class="mt-2 flex flex-col gap-1.5 text-[15px]">${similar.map(c => `<li><a href="/check/${encodeURIComponent(c.number)}" class="${link}">${escapeHtml(niceName(c.name))}</a>${c.incorporated ? ` <span class="text-sm text-[#4E5B4C]">· since ${escapeHtml(c.incorporated.slice(0, 4))}</span>` : ''}</li>`).join('')}</ul>
              <p class="mt-2 text-xs text-[#4E5B4C]">From the Companies House register. Not an endorsement.</p>
            </nav>`
    : ''

  // The questions people search before hiring ("is X active", "how long", "is X checked"), each answered from the
  // register and Hobwell's own record, as headings search engines can read.
  const years = r.sheet.incorporated ? yearsSince(r.sheet.incorporated) : null
  const answers = [
    {
      q: `Is ${name} active on Companies House?`,
      a: r.trading
        ? `Yes. Companies House lists it as ${escapeHtml(r.status.toLowerCase())}, and it isn’t being struck off or in insolvency.`
        : `Companies House lists it as ${escapeHtml(r.status.toLowerCase())}${r.ceased ? `: it ${escapeHtml(r.ceased)}` : ''}. Don’t pay a deposit to a company that isn’t trading.`,
    },
    years !== null && {
      q: `How long has ${name} been trading?`,
      a: `It was incorporated in ${escapeHtml(monthYear(r.sheet.incorporated!))}, ${years < 1 ? 'less than a year ago' : `${years} year${years === 1 ? '' : 's'} ago`}.${years < 2 ? ' Newer companies have less of a track record, so keep any deposit small.' : ''}`,
    },
    {
      q: `Is ${name} checked on Hobwell?`,
      a: r.hobwellRecord
        ? `Yes. It has a <a href="/r/${encodeURIComponent(r.hobwellRecord)}" class="${link}">Hobwell record</a>, with its ID and insurance checked against the official source.`
        : 'Not yet. Hobwell hasn’t checked its ID or insurance, so ask to see proof of public liability insurance and any trade registration before you hire.',
    },
    // What people search before hiring a gas or electrical firm. Hobwell only vouches for what it has checked, so
    // for anyone else the answer is how to check, on the official register.
    !r.hobwellRecord && r.sic.some(code => code.startsWith('4322')) && {
      q: `Is ${name} Gas Safe registered?`,
      a: `Hobwell hasn’t checked. Anyone working on gas appliances must be on the Gas Safe Register, so check the engineer’s licence number on the <a href="https://www.gassaferegister.co.uk/find-an-engineer-or-check-the-register/" rel="noopener noreferrer" class="${link}">Gas Safe Register</a> before work starts, and ask to see their ID card.`,
    },
    !r.hobwellRecord && r.sic.some(code => code.startsWith('4321')) && {
      q: `Is ${name} registered with NICEIC or NAPIT?`,
      a: `Hobwell hasn’t checked. The <a href="https://www.electricalcompetentperson.co.uk/" rel="noopener noreferrer" class="${link}">Electrical Competent Person Register</a> searches NICEIC, NAPIT and the other approved schemes at once. Notifiable work, like a new consumer unit, needs a registered electrician or building control sign-off.`,
    },
  ].filter((x): x is { q: string; a: string } => Boolean(x))
  const answersHtml = `
            <div class="mt-6 flex flex-col gap-4 border-t border-[#DDE2D5] pt-4">
              ${answers.map(x => `<div><h3 class="text-base font-normal tracking-tight text-[#263E34]">${x.q}</h3><p class="mt-1 max-w-3xl text-[15px] leading-relaxed text-[#4E5B4C]">${x.a}</p></div>`).join('')}
            </div>`

  // Guides and one-tap common jobs for the work this company is registered for (lib/check/local-links.ts).
  const services = servicesForSic(r.sic)
  const [guides, starters] = services.length ? await Promise.all([publishedGuides().catch(() => []), standardBriefs().catch(() => [])]) : [[], []]
  const matchedGuides = guides.filter(g => g.data.service && services.includes(g.data.service)).slice(0, 3)
  const matchedJobs = starters.filter(s => services.includes(s.service)).slice(0, 4)
  const planningHtml = matchedGuides.length || matchedJobs.length
    ? `
            <nav aria-label="Guides and common jobs" class="mt-6 border-t border-[#DDE2D5] pt-4">
              <p class="text-sm text-[#4E5B4C]">Planning a job like this?</p>
              ${matchedGuides.length ? `<ul class="mt-2 flex flex-col gap-1.5 text-[15px]">${matchedGuides.map(g => `<li><a href="/guides/${encodeURIComponent(g.slug)}" class="${link}">${escapeHtml(g.data.title.replace(/\s*\(\d{4}\)\s*$/, ''))}</a></li>`).join('')}</ul>` : ''}
              ${matchedJobs.length ? `<ul class="mt-3 flex flex-wrap gap-2">${matchedJobs.map(s => `<li><a href="/brief?start=${encodeURIComponent(s.slug)}" class="inline-flex rounded-full border border-[#DDE2D5] px-3 py-1.5 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">Get quotes: ${escapeHtml(s.title.charAt(0).toLowerCase() + s.title.slice(1))}</a></li>`).join('')}</ul>` : ''}
            </nav>`
    : ''

  const localLinks = local.length
    ? `
            <nav aria-label="Compare locally" class="mt-6 border-t border-[#DDE2D5] pt-4">
              <p class="text-sm text-[#4E5B4C]">Compare before you choose</p>
              <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">${local.map(l => `<li><a href="${l.href}" class="${link}">${escapeHtml(l.label)}</a></li>`).join('')}</ul>
            </nav>`
    : ''

  return `
          <section id="company-context" aria-labelledby="context-title" class="mt-6 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h2 id="context-title" class="text-lg font-normal tracking-tight">About ${name}</h2>
            <p class="mt-3 max-w-3xl text-pretty text-[15px] leading-relaxed text-[#263E34]">${sentences.join(' ')}</p>
            ${answersHtml}
            ${guidance}
            <div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
              <a href="/brief?${escapeHtml(new URLSearchParams({ ...(services[0] ? { service: services[0] } : {}), utm_source: 'hobwell', utm_medium: 'check', utm_campaign: 'compare' }).toString())}" class="${button}">Get 3 blind quotes from checked professionals</a>
              ${claim}
              <a href="/tools/company-watch?number=${encodeURIComponent(r.number)}" class="${link} text-sm">Get an email if its status changes</a>
              ${correction}
            </div>
            ${localLinks}
            ${planningHtml}
            ${similarHtml}
          </section>`
}
