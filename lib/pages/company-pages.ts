import { shellPage } from '@/lib/pages/shell'

// Contact, help and about on the new design (drafts at /draft/contact, /draft/help, /draft/about). Built from
// chapter 28 (Y-053 to Y-068), chapter 25 (support and help content), chapter 29 (signposts for fraud and disputes)
// and the homepage's components and word list. Facts (hours, reply time, fees, phone numbers) are the ones the live
// site already publishes; nothing new is promised here.

const WHATSAPP = 'https://wa.me/447561453337'
const draft = (path: string, title: string, description: string, crumb: string, body: string, scripts = '') =>
  shellPage({ title, description, path, noindex: true, crumbs: [{ label: 'Home', href: '/' }, { label: crumb }], body, scripts })

const emergencies = `
      <aside class="span-4 card stack gap-2" aria-labelledby="urgent-title">
        <h2 id="urgent-title" class="h3">Something can’t wait?</h2>
        <ul class="link-list urgent">
          <li><strong>Smell gas?</strong> Leave the house and call the National Gas Emergency line on <a class="link" href="tel:08001119999">0800 111 999</a>, free, any time.</li>
          <li><strong>Sparks, smoke or fire?</strong> Call <a class="link" href="tel:999">999</a>.</li>
          <li><strong>Power cut?</strong> Call <a class="link" href="tel:105">105</a> from any phone.</li>
          <li><strong>Water pouring through?</strong> Turn off your stopcock first, usually under the kitchen sink.</li>
        </ul>
      </aside>`

export function contactPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Contact Hobwell</h1>
            <p class="lead">Message us on WhatsApp or email. A person reads every message and replies.</p>
          </div>
          <dl class="rows contact-rows">
            <div><dt>WhatsApp</dt><dd><a class="link link-block" href="${WHATSAPP}">07561 453337</a><span class="row-note">Quick questions, or a photo of a quote</span></dd></div>
            <div><dt>Email</dt><dd><a class="link link-block" href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a><span class="row-note">Longer questions and corrections</span></dd></div>
            <div><dt>When we’re around</dt><dd>Monday to Saturday, 8am to 6pm<span class="row-note">Replies within 2 working hours</span></dd></div>
            <div><dt>Sundays and bank holidays</dt><dd>Closed<span class="row-note">We reply the next working day</span></dd></div>
          </dl>
          <div class="stack gap-1">
            <h2 class="h3">It helps to have ready</h2>
            <p>The builder’s company name or number, and the quote if your question is about one.</p>
          </div>
        </div>
        ${emergencies}
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="fix-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="fix-title" class="h2">Is a check wrong?</h2>
          <p>Email us the company number and what looks wrong. We compare it with the Companies House record and correct anything we got wrong. Companies can ask too.</p>
          <a class="btn btn-secondary" href="mailto:hello@hobwell.co.uk?subject=Correction%20to%20a%20company%20check">Email a correction</a>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="else-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="else-title" class="h2">Problems we can’t solve, and who can</h2>
          <ul class="ticks ticks--done">
            <li><strong>Lost money to a builder, or think it’s a scam?</strong> Call your bank straight away, then report it to <a class="link" href="https://www.actionfraud.police.uk/" target="_blank" rel="noopener noreferrer">Action Fraud<span class="sr-only"> (opens in a new tab)</span></a> on 0300 123 2040.</li>
            <li><strong>A dispute about work or a refund?</strong> The <a class="link" href="https://www.citizensadvice.org.uk/consumer/" target="_blank" rel="noopener noreferrer">Citizens Advice consumer helpline<span class="sr-only"> (opens in a new tab)</span></a> on 0808 223 1133 can tell you your rights and report traders to Trading Standards.</li>
          </ul>
          <p class="small">We only use your message to reply to you. <a class="link" href="/privacy">Privacy and cookies</a></p>
        </div>
      </div>
    </section>`
  return draft('/contact', 'Contact Hobwell | Hobwell', 'Message Hobwell on WhatsApp or email. Monday to Saturday, 8am to 6pm, replies within 2 working hours.', 'Contact', body)
}

const QA: { group: string; items: [string, string][] }[] = [
  {
    group: 'Checking a builder',
    items: [
      ['Is it free?', 'Yes. Checks are free for homeowners, with no account.'],
      ['Will the builder know it was me?', 'No. Checks are anonymous, and we never tell a builder who looked.'],
      ['Where does the information come from?', 'Companies House, HMRC and Ofcom. Company records are never more than a day old. <a class="link" href="/rules#checks-title">How Hobwell reads the record</a>'],
      ['What can’t a check tell me?', 'How good their work is, or whether they’re insured. Always get written quotes and ask to see insurance and registrations.'],
      ['My builder isn’t on the list. What now?', 'Sole traders and partnerships aren’t on the company register. <a class="link" href="/check#not-a-company">See the other checks you can do</a>.'],
    ],
  },
  {
    group: 'Quotes and paying',
    items: [
      ['Do you see my quote?', 'No. The quote checker reads it in your browser and nothing is sent to us.'],
      ['How much deposit should I pay?', 'As little as possible, linked to materials, with the rest in stages as work is done. Pay by credit card where you can. <a class="link" href="/tools/quote-analyser">Check your quote</a>'],
      ['Does Hobwell ever hold my money?', 'Never. You pay the builder directly.'],
    ],
  },
  {
    group: 'Watching a company',
    items: [
      ['What emails will I get?', 'Only an email if the company’s record changes, such as insolvency, a strike-off proposal or overdue accounts. Nothing else.'],
      ['How do I stop them?', 'Every email has a link to stop watching. One press of the button and we delete the alert.'],
    ],
  },
  {
    group: 'Hobwell',
    items: [
      ['How does Hobwell make money?', 'Builders pay one fixed fee, only when a customer chooses them. Never per lead, and nobody can pay to be first.'],
      ['Is Hobwell part of the government?', 'No. Hobwell is an independent company that reads public records.'],
      ['How does Hobwell check builders who join?', 'They show us ID and insurance, and we check both. You’ll see it on their company check.'],
    ],
  },
]

export function helpPage() {
  const groups = QA.map(
    (g, gi) => `
          <section class="stack gap-1" aria-labelledby="g${gi}">
            <h2 id="g${gi}" class="h3">${g.group}</h2>
            ${g.items.map(([q, a]) => `<details class="qa-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}
          </section>`,
  ).join('')
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Help</h1>
            <p class="lead">Short answers to what people ask most. Can’t find yours? <a class="link" href="/contact">Message us</a>.</p>
          </div>
          ${groups}
        </div>
        ${emergencies}
      </div>
    </section>`
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QA.flatMap(g => g.items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } }))) }
  return shellPage({ title: 'Help | Hobwell', description: 'Answers about checking a builder, quotes and deposits, watching a company, and how Hobwell works.', path: '/help', noindex: true, crumbs: [{ label: 'Home', href: '/' }, { label: 'Help' }], body, jsonLd: [faq] })
}

export function aboutPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">About Hobwell</h1>
            <p class="lead">Hobwell helps homeowners check a builder before they pay, and helps good builders show they’re checked.</p>
          </div>
          <div class="stack gap-2">
            <h2 class="h2">Who runs it</h2>
            <p>Rais Latif started Hobwell in High Wycombe. He found that matching homeowners with good builders, and builders with good customers, was far too messy.</p>
          </div>
          <div class="stack gap-2">
            <h2 class="h2">How we make money</h2>
            <p>Builders pay one fixed fee, only when a customer chooses them. Never per lead, and nobody can pay to be first. Checks are free for homeowners.</p>
          </div>
          <div class="stack gap-2">
            <h2 class="h2">What we hold ourselves to</h2>
            <ul class="ticks ticks--done">
              <li>We never hold your money. You pay the builder directly.</li>
              <li>Nobody can pay to rank higher or to hide anything on their check.</li>
              <li>Checks show facts from official records, dated, with a link to the source.</li>
              <li>Companies can see their own check and ask us to correct mistakes.</li>
              <li>We’re independent: not part of Companies House or the government.</li>
            </ul>
          </div>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="co-title">
          <h2 id="co-title" class="h3">Hobwell Ltd</h2>
          <p>Registered in England and Wales, company number 17643305.</p>
          <p>84 Hughenden Road, High Wycombe, Buckinghamshire, HP13 5DU.</p>
          <a class="link link-block" href="/check/17643305">Check Hobwell’s own record</a>
          <a class="link link-block" href="/contact">Contact us</a>
        </aside>
      </div>
    </section>`
  return draft('/about', 'About Hobwell | Hobwell', 'Who runs Hobwell, how it makes money and what it holds itself to. Independent, never holds your money, nobody can pay to be first.', 'About', body)
}
