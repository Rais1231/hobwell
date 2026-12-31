import { shellPage } from '@/lib/pages/shell'

// Guides, built from scratch (runs/2026-12-31-guides-build.md). One template from chapter 28 (Y-025 to Y-032) and
// chapter 18 (G-027 snippet answer, G-034 hub, G-035 breadcrumbs): the answer first, question headings, a checklist
// to keep, the tool where it helps, sources, author and date. Guides are written from what people search, answered
// from official sources; nothing comes from the old guide pages.

type Section = { q: string; body: string }
export type Guide = {
  slug: string
  title: string
  seoTitle?: string
  description: string
  answer: string
  checklist: string[]
  sections: Section[]
  sources: [string, string][]
  updated: string
}

const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

export const GUIDES: Guide[] = [
  {
    slug: 'how-to-check-a-builder-is-reputable',
    title: 'How to check a builder is reputable',
    seoTitle: 'How to check a builder is reputable in the UK',
    description: 'There’s no licence for builders in the UK. Here’s how to check their company, insurance and registrations, and spot a cowboy builder, before you pay.',
    answer:
      'There’s no licence for builders in the UK, so you check them yourself. Look at 4 things: the company record, their insurance, any registration the work needs, and past work. Then get a written quote and keep any deposit small.',
    checklist: [
      'Company record checked: trading, accounts on time',
      'Insurance certificate seen, in the same business name',
      'Registration checked on the scheme’s own website',
      'Past work seen, or a recent customer spoken to',
      'Written quote with a fixed price and staged payments',
      'Small deposit, paid by card or bank transfer',
    ],
    sections: [
      {
        q: 'Is there a register of UK builders?',
        body: `<p>No. Anyone can call themselves a builder. There are voluntary schemes, such as ${ext('https://www.trustmark.org.uk/', 'TrustMark')}, the government-endorsed quality scheme, but most builders aren’t in one, and that isn’t a warning sign on its own.</p>`,
      },
      {
        q: 'How do I check a builder is registered?',
        body: `<p>If they trade as a limited company, it must be on the Companies House register. <a class="link" href="/check">Check the company</a> to see if it’s trading and filing its accounts on time.</p><p>If they say they’re in a scheme, look them up on that scheme’s own website. A logo on a van or a quote proves nothing.</p>`,
      },
      {
        q: 'How do I check a builder’s insurance?',
        body: '<p>Ask for their public liability insurance certificate. Check the business name matches, the dates cover your job, and the insurer is named. If in doubt, call the insurer to confirm the policy is live.</p>',
      },
      {
        q: 'What are the signs of a cowboy builder?',
        body: `<ul class="ticks">
            <li>They knock on your door offering work, or say you need urgent repairs</li>
            <li>They want cash, or a large payment before starting</li>
            <li>They won’t give a written quote or a full business address</li>
            <li>They push you to decide today</li>
          </ul><p>Any one of these is a reason to stop and check. <a class="link" href="/tools/quote-analyser">Check their quote</a> for the warning signs.</p>`,
      },
      {
        q: 'What if I’ve already paid a cowboy builder?',
        body: '<p>Act quickly. Call your bank if you paid by card or transfer. <a class="link" href="/help#g0">How to get a deposit back</a> and <a class="link" href="/help#g2">how to report a builder</a>.</p>',
      },
    ],
    sources: [
      ['Citizens Advice: getting work done on your home', 'https://www.citizensadvice.org.uk/consumer/'],
      ['TrustMark', 'https://www.trustmark.org.uk/'],
      ['Companies House', 'https://www.gov.uk/government/organisations/companies-house'],
    ],
    updated: '2026-12-31',
  },
]

export const guideBySlug = (slug: string) => GUIDES.find(g => g.slug === slug) ?? null

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const words = (g: Guide) => [g.answer, ...g.checklist, ...g.sections.map(s => s.q + ' ' + s.body.replace(/<[^>]+>/g, ' '))].join(' ').split(/\s+/).length

export function guidePage(g: Guide) {
  const minutes = Math.max(1, Math.round(words(g) / 200))
  const body = `
    <article>
      <section class="section section--short" aria-labelledby="page-title">
        <div class="container grid top">
          <div class="span-8 stack gap-4">
            <header class="stack gap-2">
              <h1 id="page-title" class="h1 h1--result">${g.title}</h1>
              <p class="small">By Hobwell · Updated ${longDate(g.updated)} · ${minutes} minute read</p>
            </header>
            <p class="lead">${g.answer}</p>
            ${g.sections.map((s, i) => `<section class="stack gap-2" aria-labelledby="s${i}"><h2 id="s${i}" class="h2">${s.q}</h2>${s.body}</section>`).join('')}
            <section class="stack gap-1" aria-labelledby="sources-title">
              <h2 id="sources-title" class="h3">Sources</h2>
              <ul class="link-list">${g.sources.map(([label, href]) => `<li>${ext(href, label)}</li>`).join('')}</ul>
            </section>
          </div>
          <aside class="span-4 card stack gap-2 keep" aria-labelledby="keep-title">
            <h2 id="keep-title" class="h3">Before you pay: a checklist</h2>
            <ul class="ticks ticks--done">${g.checklist.map(c => `<li>${c}</li>`).join('')}</ul>
            <button type="button" class="btn btn-secondary btn-sm" data-print>Print the checklist</button>
          </aside>
        </div>
      </section>
    </article>
    <section class="section section--short tint" aria-labelledby="more-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="more-title" class="h3">More answers</h2>
          <a class="link link-block" href="/guides">All guides and answers</a>
        </div>
      </div>
    </section>`
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: g.seoTitle ?? g.title,
    description: g.description,
    dateModified: g.updated,
    author: { '@type': 'Organization', name: 'Hobwell', url: 'https://hobwell.co.uk/' },
  }
  return shellPage({
    title: `${g.seoTitle ?? g.title} | Hobwell`,
    description: g.description,
    path: `/guides/${g.slug}`,
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Guides', href: '/guides' }, { label: g.title }],
    jsonLd: [article],
    body,
    scripts: `<script>document.querySelector('[data-print]')?.addEventListener('click', () => print());</script>`,
  })
}

// The hub (G-034): grouped by what people are trying to do, linking each question to where it's answered.
const HUB: { title: string; links: [string, string][] }[] = [
  {
    title: 'Choosing a builder',
    links: [
      ['How to check a builder is reputable', '/guides/how-to-check-a-builder-is-reputable'],
      ['How to check a gas engineer', '/draft/trade/heating-engineers/high-wycombe#check-title'],
      ['How to check an electrician is qualified', '/draft/trade/electricians/high-wycombe#check-title'],
      ['Does a gardener need a waste carrier licence?', '/draft/trade/gardeners/high-wycombe#check-title'],
    ],
  },
  {
    title: 'Quotes and deposits',
    links: [
      ['What should a builder’s quote include?', '/draft/quote#qa-title'],
      ['Is a quote legally binding in the UK?', '/draft/quote#qa-title'],
      ['How much deposit can a builder ask for?', '/draft/quote#qa-title'],
    ],
  },
  {
    title: 'When something goes wrong',
    links: [
      ['Can I get my deposit back from a builder?', '/help#g0'],
      ['My builder hasn’t finished the work', '/help#g1'],
      ['How do I report a builder?', '/help#g2'],
      ['What does “proposal to strike off” mean?', '/help#g3'],
    ],
  },
]

export function guidesHubPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Guides to hiring a builder</h1>
            <p class="lead">Short answers to what homeowners search, from official advice.</p>
          </div>
          ${HUB.map((g, i) => `<section class="stack gap-1" aria-labelledby="h${i}"><h2 id="h${i}" class="h3">${g.title}</h2><ul class="link-list">${g.links.map(([label, href]) => `<li><a class="link" href="${href}">${label}</a></li>`).join('')}</ul></section>`).join('')}
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Guides to hiring a builder | Hobwell',
    description: 'How to check a builder, what a quote should include, deposits, and what to do when work goes wrong. Short answers from official advice.',
    path: '/guides',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Guides' }],
    body,
  })
}
