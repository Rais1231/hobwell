import 'server-only'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { shareImage } from '@/lib/share-cards'

// /checkatrade-alternative, /bark-alternative, /mybuilder-alternative: for tradespeople searching for an alternative.
//
// These pages name other companies, which UK comparative advertising rules (CAP Code 3.33 to 3.44) allow when every
// claim is accurate, checkable, compares like with like and doesn't denigrate. So:
//   - Each claim about another company is about how it charges, taken from its own public pages, with the date it
//     was checked (CHECKED_ON) and a link to its site. Re-check them and update CHECKED_ON at least every 3 months.
//   - Each page says when the other company may suit a business better.
//   - No logos, no "scam" or review claims, and a clear note that Hobwell isn't connected with them.
//   - Hobwell's own facts come from lib/match-fees.ts and match the business page and lib/matching.ts.

const CHECKED_ON = '27 December 2026'

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB')}`
const fees = Object.values(MATCH_FEE_BANDS).map(b => b.pence)
const FEE_RANGE = `${pounds(Math.min(...fees))} to ${pounds(Math.max(...fees))}`

type Row = { label: string; hobwell: string; them: string }

const HOBWELL = {
  when: 'Once, when a customer chooses your quote. Quoting is free.',
  cost: `A fixed match fee of ${FEE_RANGE}, set by the size of the job. Nothing else.`,
  contract: 'None. No subscription, nothing to cancel.',
  competition: 'Each job goes to at most three checked professionals.',
  quiet: 'Full refund if the customer doesn’t reply within 7 days.',
}

export const ALTERNATIVES = {
  checkatrade: {
    name: 'Checkatrade',
    site: 'https://www.checkatrade.com',
    model: 'a membership directory',
    headline: 'A Checkatrade alternative with no monthly fee and no contract.',
    intro: 'Checkatrade is a membership directory: you pay a monthly fee to be listed, and customers search and contact members. Hobwell works the other way round. You join free, quote on clear briefs, and pay one fixed fee only when a customer chooses you.',
    rows: [
      { label: 'When you pay', hobwell: HOBWELL.when, them: 'Every month for a paid membership, whether or not work comes in. A free basic profile is also offered.' },
      { label: 'What it costs', hobwell: HOBWELL.cost, them: 'At the time of checking, paid memberships start at £30 a month + VAT. Plans that include leads cost more, priced by trade, area and the number of leads.' },
      { label: 'Contract', hobwell: HOBWELL.contract, them: 'Paid memberships are on a 12-month contract.' },
      { label: 'Who else is after the job', hobwell: HOBWELL.competition, them: 'Customers browse the members listed for their area and choose who to contact.' },
      { label: 'If a customer goes quiet', hobwell: HOBWELL.quiet, them: 'Your monthly fee is the same either way.' },
    ] as Row[],
    suits: 'Checkatrade is a well-known name with many homeowners, and members can build up a large number of published reviews. If you already get steady work from a long-standing Checkatrade profile, it may well be worth keeping, and you can use Hobwell alongside it.',
  },
  bark: {
    name: 'Bark',
    site: 'https://www.bark.com',
    model: 'a pay-per-lead marketplace',
    headline: 'A Bark alternative where you only pay when you win the job.',
    intro: 'Bark is a pay-per-lead marketplace: you buy credits and spend them to respond to customer requests, and several professionals can respond to each one. On Hobwell, quoting is free and you pay one fixed fee only when a customer chooses your quote.',
    rows: [
      { label: 'When you pay', hobwell: HOBWELL.when, them: 'When you respond to a request, before you know whether you’ll win it.' },
      { label: 'What it costs', hobwell: HOBWELL.cost, them: 'Credits, at a standard rate of £1.80 each at the time of checking (cheaper in bigger packs). Each request shows how many credits it costs, which depends on the service, job size, location and demand.' },
      { label: 'Contract', hobwell: HOBWELL.contract, them: 'No contract: you buy credits when you want them.' },
      { label: 'Who else is after the job', hobwell: HOBWELL.competition, them: 'Up to five professionals can respond to each request.' },
      { label: 'If a customer goes quiet', hobwell: HOBWELL.quiet, them: 'Credits are spent when you respond. Bark has its own refund policy, so check it for the details.' },
    ] as Row[],
    suits: 'Bark covers a very wide range of services across the UK, far beyond home trades, and lets you pick exactly which requests to pay for. If you offer services Hobwell doesn’t cover, or prefer choosing leads one by one, it may suit you better, and you can use Hobwell alongside it.',
  },
  mybuilder: {
    name: 'MyBuilder',
    site: 'https://www.mybuilder.com',
    model: 'a shortlist-fee marketplace',
    headline: 'A MyBuilder alternative with a fee you get back if the customer goes quiet.',
    intro: 'MyBuilder charges no membership fee. You pay a shortlist fee when a customer shortlists you and shares their contact details, whether or not you win the job. Hobwell is similar in having no monthly fee, but you only pay when a customer actually chooses your quote, and you get the fee back if they don’t reply.',
    rows: [
      { label: 'When you pay', hobwell: HOBWELL.when, them: 'When a customer shortlists you and shares their contact details, whether or not you win the job.' },
      { label: 'What it costs', hobwell: HOBWELL.cost, them: 'A shortlist fee shown before you express interest, from £7 + VAT at the time of checking, varying with the job’s likely size, value and location.' },
      { label: 'Contract', hobwell: HOBWELL.contract, them: 'No membership or joining fee.' },
      { label: 'Who else is after the job', hobwell: HOBWELL.competition, them: 'The customer shortlists from the tradespeople who express interest in the job.' },
      { label: 'If a customer goes quiet', hobwell: HOBWELL.quiet, them: 'The shortlist fee is non-refundable, though MyBuilder may credit it in some cases, such as a customer who can’t be reached.' },
    ] as Row[],
    suits: 'MyBuilder has no monthly fee either, a large UK customer base and plenty of bigger building and renovation projects. If that’s the work you’re after, it may suit you well, and you can use Hobwell alongside it.',
  },
} as const

export type AlternativeKey = keyof typeof ALTERNATIVES

export async function alternativePage(origin: string, key: AlternativeKey) {
  const c = ALTERNATIVES[key]
  const template = await loadTemplate('town')
  const path = `/${key}-alternative`
  const signUp = `/sign-up?as=trade&utm_source=hobwell&utm_medium=compare&utm_campaign=${key}`
  const cta = `<a href="${signUp}" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1B3B30] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#244B3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73] focus-visible:ring-offset-2">Join Hobwell free${icon('arrow-right', 16)}</a>`

  const tableRows = c.rows
    .map(
      r => `
              <tr class="border-b border-[#DDE2D5] align-top">
                <th scope="row" class="py-4 pr-4 text-left text-sm font-normal text-[#465245]">${escapeHtml(r.label)}</th>
                <td class="bg-[#F0F3E9] px-4 py-4 text-[15px] leading-relaxed text-[#263E34]"><span class="flex items-start gap-2">${icon('check', 16, 'mt-1 text-[#244B3D]')}${escapeHtml(r.hobwell)}</span></td>
                <td class="py-4 pl-4 text-[15px] leading-relaxed text-[#465245]">${escapeHtml(r.them)}</td>
              </tr>`,
    )
    .join('')

  const faqs: [string, string][] = [
    [`Can I use Hobwell alongside ${c.name}?`, `Yes. Hobwell has no contract and no monthly fee, so there’s nothing to lose by joining while you keep ${c.name}. Many businesses use more than one way to find work.`],
    [`Is Hobwell connected with ${c.name}?`, `No. Hobwell is an independent UK company and has no connection with ${c.name}. ${c.name} is a trade mark of its owner.`],
    ['What does Hobwell check before I get jobs?', 'Your ID and public liability insurance, plus registrations like Gas Safe or an electrical competent person scheme where the work needs them. If you give a company number, we also confirm you’re a director of that company.'],
    ['When exactly do I pay on Hobwell?', `Once, when a customer chooses your quote, from the card you add when you join. It’s a fixed ${FEE_RANGE} depending on the job’s size, and it’s refunded in full if the customer doesn’t reply to you within 7 days.`],
  ]
  const faqHtml = faqs
    .map(([q, a]) => `<details class="group border-t border-[#DDE2D5] py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] text-[#263E34] [&amp;::-webkit-details-marker]:hidden">${escapeHtml(q)}${icon('plus', 16, 'text-[#929E73] transition-transform group-open:rotate-45 motion-reduce:transition-none')}</summary><p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#465245]">${escapeHtml(a)}</p></details>`)
    .join('')

  const others = (Object.keys(ALTERNATIVES) as AlternativeKey[])
    .filter(k => k !== key)
    .map(k => `<a href="/${k}-alternative" class="${link}">${escapeHtml(ALTERNATIVES[k].name)} alternative</a>`)
    .join(' · ')

  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'For trades & professionals', href: '/business' }, { name: `${c.name} alternative` }])}
      <section class="pb-12 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>For tradespeople</p>
        <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-5xl">${escapeHtml(c.headline)}</h1>
        <p class="mt-5 max-w-2xl text-pretty text-[17px] leading-relaxed text-[#465245]">${escapeHtml(c.intro)}</p>
        <div class="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          ${cta}
          <a href="#compare-title" class="border-b border-[#929E73] pb-0.5 text-sm text-[#244B3D]">See the comparison</a>
        </div>
      </section>

      <section aria-labelledby="compare-title" class="border-t border-[#DDE2D5] py-12">
        <h2 id="compare-title" class="text-2xl font-normal tracking-tight">Hobwell and ${escapeHtml(c.name)}, side by side</h2>
        <div class="mt-6 overflow-x-auto">
          <table class="w-full min-w-[38rem] border-collapse">
            <caption class="sr-only">How Hobwell and ${escapeHtml(c.name)} charge tradespeople</caption>
            <thead>
              <tr class="border-b-2 border-[#263E34] text-left">
                <th scope="col" class="w-[22%] py-3 pr-4 text-sm font-normal text-[#465245]"><span class="sr-only">Question</span></th>
                <th scope="col" class="w-[39%] bg-[#244B3D] px-4 py-3 text-base font-normal text-[#FFFFFF]">Hobwell</th>
                <th scope="col" class="w-[39%] py-3 pl-4 text-base font-normal text-[#263E34]">${escapeHtml(c.name)}</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <p class="mt-3 max-w-3xl text-xs leading-relaxed text-[#465245]">${escapeHtml(c.name)}’s details are from its own public website, checked on ${CHECKED_ON}. Prices and terms change, so check <a href="${c.site}" rel="noopener nofollow" class="${link}">${escapeHtml(c.site.replace('https://www.', ''))}</a> before you decide. Spotted something out of date? Tell us at <a href="mailto:hello@hobwell.co.uk" class="${link}">hello@hobwell.co.uk</a> and we’ll correct it.</p>
      </section>

      <section aria-labelledby="suits-title" class="grid gap-8 border-t border-[#DDE2D5] py-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="suits-title" class="text-2xl font-normal tracking-tight">When ${escapeHtml(c.name)} may suit you better</h2>
          <p class="mt-3 text-[15px] leading-relaxed text-[#465245]">${escapeHtml(c.suits)}</p>
        </div>
        <div>
          <h2 class="text-2xl font-normal tracking-tight">When Hobwell may suit you better</h2>
          <ul class="mt-4 flex flex-col">
            ${[
              'You’re tired of paying before you know a job is real.',
              'You’d rather compete with two other checked businesses than a crowd.',
              'You don’t want a monthly fee or a contract.',
              'You want customers to see your checks and record, not just who replied first.',
            ]
              .map(t => `<li class="flex items-start gap-2 border-t border-[#DDE2D5] py-3 text-[15px] text-[#263E34]">${icon('check', 16, 'mt-1 text-[#244B3D]')}${escapeHtml(t)}</li>`)
              .join('')}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-title" class="border-t border-[#DDE2D5] py-12">
        <h2 id="faq-title" class="text-2xl font-normal tracking-tight">Questions</h2>
        <div class="mt-4 max-w-3xl border-b border-[#DDE2D5]">${faqHtml}</div>
        <p class="mt-6 text-sm text-[#465245]">More comparisons: ${others} · <a href="/no-lead-fees" class="${link}">Work out what your leads cost</a></p>
      </section>

      <section class="mb-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#DDE2D5] bg-[#F0F3E9] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 class="text-lg font-normal tracking-tight">Only pay when you win the job</h2>
          <p class="mt-1 text-sm text-[#465245]">No sign-up fee, no monthly fee, no contract. Refunded if the customer goes quiet.</p>
        </div>
        ${cta}
      </section>`

  return renderPage(
    template,
    {
      title: `${c.name} alternative for tradespeople: no monthly fee, pay only when you win — Hobwell`,
      description: `Looking for a ${c.name} alternative? On Hobwell you quote free and pay one fixed fee (${FEE_RANGE}) only when a customer chooses you, refunded if they go quiet. No contract, at most three quotes per job.`,
      url: `${origin}${path}`,
      image: shareImage(origin, 'page', 'no-lead-fees'),
      jsonLd: [
        breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'For trades & professionals', path: '/business' }, { name: `${c.name} alternative`, path }]),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  )
}
