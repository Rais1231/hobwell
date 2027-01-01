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
      'There’s no licence for builders in the UK, so you check them yourself. Look at 4 things: the company record, their insurance, any registration the work needs, and past work. Then get the quote in writing and keep any deposit small.',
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
        q: 'Is paying by bank transfer safe?',
        body: `<p>Yes, if you check who you’re paying first:</p><ul class="ticks">
            <li>When you add them as a payee, your bank checks the account name. If it says the name doesn’t match the company, stop and call the builder.</li>
            <li>If their bank details change by email or text, call them on a number you already have. Emails and invoices can be faked.</li>
            <li>Send a small amount first, and keep the deposit small.</li>
          </ul><p>If you’re tricked into paying a scammer, tell your bank straight away. Most people are refunded within 5 working days. If your bank says no, you can go to the ${ext('https://www.financial-ombudsman.org.uk/', 'Financial Ombudsman Service')}.</p>`,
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
      ['Payment Systems Regulator: bank transfer scams', 'https://www.psr.org.uk/our-work/app-scams/'],
    ],
    updated: '2026-12-31',
  },
  {
    slug: 'what-insurance-should-a-builder-have',
    title: 'What insurance should a builder have?',
    seoTitle: 'What insurance should a builder have in the UK?',
    description: 'Public liability, employers’ liability, contract works and guarantees: what each covers, which are required by law, and how to check a builder’s certificate.',
    answer:
      'At least public liability insurance, which pays if their work damages your home or injures someone. If they employ anyone, employers’ liability is required by law. For bigger jobs, ask about contract works cover and an insurance-backed guarantee too.',
    checklist: [
      'Public liability certificate seen',
      'Business name on it matches the quote',
      'Dates cover the whole job',
      'Employers’ liability, if they have staff',
      'Contract works cover for big jobs',
      'Your home insurer told about major works',
    ],
    sections: [
      { q: 'Does a builder need insurance by law?', body: `<p>Only employers’ liability is required by law, for builders who employ people, with at least £5 million of cover. ${ext('https://www.gov.uk/employers-liability-insurance', 'GOV.UK: employers’ liability')}.</p><p>Public liability isn’t a legal requirement, but a builder without it would have to pay for any damage themselves. Don’t hire one who doesn’t have it.</p>` },
      { q: 'What does public liability insurance cover?', body: '<p>Damage their work causes to your home or belongings, and injuries to you or visitors. For example, a burst pipe from their plumbing that floods a room.</p>' },
      { q: 'What about the building work itself?', body: '<p>Contract works cover (sometimes called “all risks”) protects the half-finished job, for example if a storm damages a new extension before it’s done. Ask who insures the works until handover.</p>' },
      { q: 'What if the builder goes out of business?', body: '<p>An ordinary guarantee is worthless if the company closes. An insurance-backed guarantee or warranty still pays out. Ask if one is included, and who provides it.</p>' },
      { q: 'How do I check a builder’s insurance certificate?', body: '<p>Check the business name matches the quote, the dates cover your job, and the type of cover is right. If you’re unsure, call the insurer named on it to confirm the policy is live.</p>' },
      { q: 'Should I tell my own home insurer?', body: '<p>Yes, before major work starts. Some policies change cover while builders are in, especially if the home is empty or open to the weather.</p>' },
    ],
    sources: [
      ['GOV.UK: employers’ liability insurance', 'https://www.gov.uk/employers-liability-insurance'],
      ['Citizens Advice: getting work done on your home', 'https://www.citizensadvice.org.uk/consumer/'],
    ],
    updated: '2026-12-31',
  },
  {
    slug: 'signs-of-a-cowboy-builder',
    title: 'Signs of a cowboy builder',
    seoTitle: 'Signs of a cowboy builder, and what to do',
    description: 'What a cowboy builder is, the warning signs before you hire, and what to do if you’ve already agreed to work, including the 14-day right to cancel.',
    answer:
      'A cowboy builder does poor or dishonest work and is hard to hold to account. The warning signs come early. They knock on your door, push you to decide today, and want cash or a big payment first. There’s no written quote or real address.',
    checklist: [
      'They came to you, not you to them',
      'They want an answer today',
      'They want cash, or most of the money first',
      'No written quote, or a vague one',
      'No business address or landline',
      'A price far below the other quotes',
    ],
    sections: [
      { q: 'What is a cowboy builder?', body: '<p>Someone who takes on building work they don’t do properly or honestly: poor work, unfinished jobs, surprise extra costs, or disappearing with a deposit.</p>' },
      { q: 'What are the warning signs?', body: '<ul class="ticks"><li>They knock on your door saying you need urgent repairs</li><li>They push you to decide or pay today</li><li>They ask for cash, or a large payment before starting</li><li>They won’t give a written quote, a full address or a landline</li><li>Their price is far lower than everyone else’s</li><li>They won’t let you see past work or speak to past customers</li></ul><p>Someone at your door now? <a class="link" href="/doorstep">What to do about a doorstep offer</a>.</p>' },
      { q: 'How do I check before I hire?', body: '<p><a class="link" href="/check">Check the company’s official record</a>, ask for their insurance certificate, and <a class="link" href="/tools/quote-analyser">check the quote</a> for the warning signs. <a class="link" href="/guides/how-to-check-a-builder-is-reputable">How to check a builder is reputable</a>.</p>' },
      { q: 'Agreed at your door? You can usually cancel', body: '<p>Usually yes. If you agreed the contract at home or away from their business premises, you normally have 14 days to cancel. They should tell you this in writing.</p>' },
      { q: 'How do I report a cowboy builder?', body: `<p>Through the ${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice consumer helpline')} on 0808 223 1133, who pass reports to Trading Standards. If it’s fraud, also report it to Action Fraud.</p>` },
    ],
    sources: [['Citizens Advice: getting work done on your home', 'https://www.citizensadvice.org.uk/consumer/']],
    updated: '2026-12-31',
  },
  {
    slug: 'how-to-get-money-back-from-a-builder',
    title: 'How to get money back from a builder',
    seoTitle: 'How to get money back from a builder in the UK',
    description: 'Step by step: write to them, use your card’s protection, a trade scheme’s dispute service, or the small claims court for up to £10,000.',
    answer:
      'Write to the builder first, saying what went wrong, what you want and a date to reply. If that fails, ask your card company about Section 75 or a chargeback. Next, try their trade scheme’s dispute service, or claim up to £10,000 in the small claims court.',
    checklist: [
      'Quote, invoices and messages kept',
      'Photos of the work, with dates',
      'Letter sent with a reply deadline',
      'Card company asked about Section 75 or chargeback',
      'Trade scheme’s dispute service tried',
      'Small claims started if all else fails',
    ],
    sections: [
      { q: 'What should I do first?', body: '<p>Gather the quote, invoices, messages and dated photos. Then write to the builder.</p><p>Say what went wrong and what you want: the work put right, or money back. Give a date to reply by, usually 14 days. <a class="link" href="/tools/complaint-letter">Write the letter with our free tool</a>.</p>' },
      { q: 'Can my bank get my money back?', body: '<p>Did the job cost between £100 and £30,000? If you paid any of it by credit card, even the deposit, the card company is equally responsible under Section 75.</p><p>If you paid by debit card, ask your bank about a chargeback, and do it quickly, as there are time limits.</p>' },
      { q: 'What if they’re in a trade scheme?', body: '<p>Schemes such as TrustMark have a dispute service. Use it before going to court: it’s free or cheap and usually quicker.</p>' },
      { q: 'Can I take a builder to small claims?', body: `<p>Yes, for claims up to £10,000 in England and Wales. You can start online, and there’s a fee based on the amount. ${ext('https://www.gov.uk/make-court-claim-for-money', 'GOV.UK: make a court claim for money')}.</p>` },
      { q: 'What if the company has closed?', body: '<p><a class="link" href="/check">Check its record</a>. If it’s in liquidation, you can claim from the liquidator as a creditor, but you may get little back. If it’s dissolved, the company no longer exists.</p>' },
    ],
    sources: [
      ['GOV.UK: make a court claim for money', 'https://www.gov.uk/make-court-claim-for-money'],
      ['Citizens Advice: getting work done on your home', 'https://www.citizensadvice.org.uk/consumer/'],
      ['Citizens Advice: getting your money back if you paid by card', 'https://www.citizensadvice.org.uk/consumer/somethings-gone-wrong-with-a-purchase/getting-your-money-back-if-you-paid-by-card-or-paypal/'],
    ],
    updated: '2027-01-01',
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
            <p class="lead lead--long">${g.answer}</p>
            ${g.sections.map((s, i) => `<section class="stack gap-2" aria-labelledby="s${i}"><h2 id="s${i}" class="h2">${s.q}</h2>${s.body}</section>`).join('')}
            <div class="stack gap-1 tier-block">
              <div class="useful-row" role="group" aria-labelledby="guide-useful-q"><span class="small" id="guide-useful-q">Did this guide answer your question?</span><button type="button" class="plain link link-tap" data-guide-useful="yes">Yes</button><button type="button" class="plain link link-tap" data-guide-useful="no">No</button></div>
              <p class="hint" role="status" data-guide-status></p>
            </div>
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
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Guides', href: '/guides' }, { label: g.title }],
    jsonLd: [article],
    body,
    // "Did this guide answer your question?" (H2-018): anonymous, question 'guide-useful', the guide's title as the note.
    scripts: `<script>document.querySelector('[data-print]')?.addEventListener('click', () => print());
  document.querySelectorAll('[data-guide-useful]').forEach(b => b.addEventListener('click', async () => {
    document.querySelectorAll('[data-guide-useful]').forEach(x => { x.disabled = true; });
    try { window.va && window.va('event', { name: 'Guide rated', data: { answer: b.dataset.guideUseful } }); } catch {}
    try { await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'guide-useful', answer: b.dataset.guideUseful, note: document.getElementById('page-title').textContent.trim() }) }); } catch {}
    document.querySelector('[data-guide-status]').textContent = b.dataset.guideUseful === 'yes' ? 'Thank you.' : 'Thank you. Ask us on the contact page and we’ll answer, and improve this guide.';
  }));</script>`,
  })
}

// The hub (G-034): grouped by what people are trying to do, linking each question to where it's answered.
const HUB: { title: string; links: [string, string][] }[] = [
  {
    title: 'Choosing a builder',
    links: [
      ['How to check a builder is reputable', '/guides/how-to-check-a-builder-is-reputable'],
      ['What insurance should a builder have?', '/guides/what-insurance-should-a-builder-have'],
      ['Signs of a cowboy builder', '/guides/signs-of-a-cowboy-builder'],
      ['How to check a gas engineer', '/heating-engineers/high-wycombe'],
      ['How to check an electrician is qualified', '/electricians/high-wycombe'],
      ['Does a gardener need a waste carrier licence?', '/gardeners/high-wycombe'],
    ],
  },
  {
    title: 'Quotes and deposits',
    links: [
      ['What should a builder’s quote include?', '/tools/quote-analyser#qa-title'],
      ['Is a quote legally binding in the UK?', '/tools/quote-analyser#qa-title'],
      ['How much deposit can a builder ask for?', '/tools/quote-analyser#qa-title'],
    ],
  },
  {
    title: 'When something goes wrong',
    links: [
      ['How to get money back from a builder', '/guides/how-to-get-money-back-from-a-builder'],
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
        <div class="span-12 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Guides to hiring a builder</h1>
            <p class="lead">Short answers to what homeowners search, from official advice.</p>
          </div>
          <div class="help-groups">${HUB.map((g, i) => `<section class="stack gap-1" aria-labelledby="h${i}"><h2 id="h${i}" class="h3">${g.title}</h2><ul class="link-list">${g.links.map(([label, href]) => `<li><a class="link" href="${href}">${label}</a></li>`).join('')}</ul></section>`).join('')}</div>
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Guides to hiring a builder | Hobwell',
    description: 'How to check a builder, what a quote should include, deposits, and what to do when work goes wrong. Short answers from official advice.',
    path: '/guides',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Guides' }],
    body,
  })
}
