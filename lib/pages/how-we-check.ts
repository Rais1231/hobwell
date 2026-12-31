import 'server-only'
import { loadTemplate, renderPage } from '@/lib/page-template'
import { breadcrumbLd, breadcrumbs } from '@/lib/pages/town'
import { homeScale, label, ui } from '@/lib/pages/ui'

// /how-we-check: where Hobwell's prices, company checks and guide facts come from, how often they're reviewed, and
// how to report a mistake. Linked from every guide and cost page, so a reader (and a search engine) can see the
// basis for what each page says. /rules covers how businesses are checked; this covers the content.

const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'

const SECTIONS: { id: string; title: string; body: string }[] = [
  {
    id: 'prices',
    title: 'Where our prices come from',
    body: `<p>Cost guides and the quote checker show <strong>typical UK prices including VAT</strong>, for an ordinary home and an ordinary visit. We set each range from published trade price guides and UK cost surveys. London and the South East are usually higher, and each guide says by how much.</p>
      <p>Every guide shows the date its prices were last checked. We review the most-read guides every few months, and any guide when a reader tells us a price looks wrong.</p>
      <p>The <strong>Hobwell Price Index</strong> adds real quotes that people choose to share anonymously (the job and the price only, never a name or a business). A job’s local figures only appear once at least 10 prices have been added, so no single quote can move them.</p>`,
  },
  {
    id: 'companies',
    title: 'How company checks work',
    body: `<p>Company checks read the <strong>official Companies House register</strong> through its public data service, and are refreshed at least once a day. We translate the record into plain English: whether the company is active, how long it has traded, whether its accounts and yearly statement are on time, director changes, and any insolvency or strike-off action.</p>
      <p>We report what the register says, in its own terms. A check describes the company, not the quality of its work, and we never publish star ratings or reviews. Where a business has been checked on Hobwell, its page also shows its ID and insurance checks and the jobs customers have signed off.</p>`,
  },
  {
    id: 'rules',
    title: 'Rules, regulations and safety',
    body: `<p>Guidance on Building Regulations, gas and electrical safety and landlords’ duties follows the official sources: GOV.UK and the Building Regulations approved documents, the Gas Safe Register, the competent person schemes for electrical work, and Electrical Safety First. Where a rule matters, the guide says who to check with.</p>
      <p>Our guides explain what to ask and check. They aren’t legal or financial advice, and for anything specific to your home we point you to building control, the relevant register, or a qualified professional.</p>`,
  },
  {
    id: 'independent',
    title: 'Nobody pays to appear',
    body: `<p>No business can pay to rank higher on Hobwell, to appear in a guide, or to change what its company check says. Businesses pay one fixed fee only when a customer chooses them through Hobwell, and that has no effect on any page. See <a href="/rules" class="${link}">the rules every business keeps</a>.</p>`,
  },
  {
    id: 'corrections',
    title: 'Spotted a mistake?',
    body: `<p>Tell us at <a href="mailto:hello@hobwell.co.uk" class="${link}">hello@hobwell.co.uk</a>, with the page and what looks wrong. We check it against the source, correct the page, and update its “last checked” date. If a company check is wrong, the fix is usually on Companies House itself, and we’ll tell you how.</p>`,
  },
]

export async function howWeCheckPage(origin: string) {
  const template = await loadTemplate('town')
  const path = '/how-we-check'
  const body = `
      ${breadcrumbs([{ name: 'Home', href: '/' }, { name: 'How we check' }])}
      <article class="max-w-2xl pb-16 pt-4 lg:pt-8">
        ${label('Our sources and methods')}
        <h1 class="mt-6 ${ui.h1}">How we check our prices and facts</h1>
        <p class="mt-6 ${ui.lead}">Where the prices, company checks and guidance on Hobwell come from, how often we review them, and how to tell us if something’s wrong.</p>
        <nav aria-label="On this page" class="mt-8 flex flex-wrap gap-2">${SECTIONS.map(s => `<a href="#${s.id}" class="rounded-full border border-[#DDE2D5] px-3 py-1.5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">${s.title}</a>`).join('')}</nav>
        ${SECTIONS.map(s => `<section id="${s.id}" aria-labelledby="${s.id}-title" class="mt-12 scroll-mt-6"><h2 id="${s.id}-title" class="${ui.h3}">${s.title}</h2><div class="mt-3 flex flex-col gap-3 text-[15px] leading-relaxed text-[#465245] [&_strong]:font-medium [&_strong]:text-[#263E34]">${s.body}</div></section>`).join('')}
      </article>`
  return homeScale(
    renderPage(
      template,
      {
        title: 'How we check our prices and facts — Hobwell',
        description: 'Where Hobwell’s prices, Companies House checks and guidance come from, how often they’re reviewed, why no business can pay to appear, and how to report a mistake.',
        url: `${origin}${path}`,
        jsonLd: [
          breadcrumbLd(origin, [{ name: 'Home', path: '/' }, { name: 'How we check', path }]),
          { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'How we check our prices and facts', url: `${origin}${path}`, publisher: { '@type': 'Organization', name: 'Hobwell', url: origin } },
        ],
      },
      body,
    ),
  )
}
