import { shellPage } from '@/lib/pages/shell'

// Help, built from scratch (runs/2026-12-31-help-rebuild.md). Questions: only ones homeowners really ask, from Google's
// UK search suggestions on 31 December 2026 (Y-067, P-011, H2-011), in their words. Answers: short first (Y-066,
// G-027), from official sources, each linked (R-001, STAN), with the tool at the point it helps (Y-028). Nothing is
// carried over from the old help page.

type QA = { q: string; a: string; source?: [string, string] }

const CA = 'https://www.citizensadvice.org.uk/consumer/'
const GROUPS: { title: string; items: QA[] }[] = [
  {
    title: 'Deposits and money',
    items: [
      {
        q: 'My builder took a deposit but hasn’t started. Can I get it back?',
        a: 'Often, yes. Write to them asking them to start by a date or refund you.</p><p>Paid by credit card for a job over £100? Your card company may refund you under Section 75. Paid by debit card? Ask your bank about a chargeback.</p><p>If the company has closed, you can claim as a creditor.',
        source: ['Citizens Advice', CA],
      },
      {
        q: 'How much deposit should I pay a builder?',
        a: 'As little as you can, and only for materials, with the rest paid in stages as work is done. A large deposit before any work starts is the money most at risk. <a class="link" href="/tools/quote-analyser">Check your quote’s terms</a>.',
        source: ['TrustMark', 'https://www.trustmark.org.uk/'],
      },
    ],
  },
  {
    title: 'Unfinished or poor work',
    items: [
      {
        q: 'My builder hasn’t finished the work. What can I do?',
        a: 'By law the work must be done in a reasonable time and with reasonable care and skill. Put the problem in writing with a date to finish, and don’t pay for work that hasn’t been done.',
        source: ['Consumer Rights Act 2015 (Citizens Advice)', CA],
      },
      {
        q: 'What can I do if a builder does a bad job?',
        a: 'You can ask them to put it right at no cost, or for money off if they can’t. Write to them, keep photos and paperwork, and if they belong to a scheme such as TrustMark, use its dispute service.',
        source: ['Citizens Advice', CA],
      },
    ],
  },
  {
    title: 'Complaining and reporting',
    items: [
      {
        q: 'How do I complain about a builder in the UK?',
        a: 'Complain to the builder in writing first. If that fails, use their trade scheme’s dispute service if they have one. Then get advice from Citizens Advice, who can also tell you about the small claims court.',
        source: ['Citizens Advice', CA],
      },
      {
        q: 'How do I report a builder to Trading Standards?',
        a: 'In England and Wales you report through the Citizens Advice consumer helpline on 0808 223 1133, or online. They pass reports to Trading Standards. If you think it’s fraud, also report it to Action Fraud.',
        source: ['Citizens Advice consumer service', CA],
      },
    ],
  },
  {
    title: 'Understanding a company’s record',
    items: [
      {
        q: 'What does “proposal to strike off” mean?',
        a: 'Companies House plans to remove the company from the register, often because it hasn’t filed accounts. If nothing changes in about 2 months, it can be dissolved. Don’t pay a deposit to a company in this state until you understand why.',
        source: ['Companies House', 'https://www.gov.uk/government/organisations/companies-house'],
      },
      {
        q: 'What does “dissolved” mean?',
        a: 'The company no longer exists. It can’t trade, and getting money back from it is very hard. If someone is still quoting under that name, ask which company you’d really be paying.',
        source: ['Companies House', 'https://www.gov.uk/government/organisations/companies-house'],
      },
      {
        q: 'Is Companies House part of the government?',
        a: 'Yes. It’s an agency of the Department for Business and Trade, and separate from HMRC. Hobwell isn’t part of either: we’re an independent company that reads its public records.',
        source: ['GOV.UK', 'https://www.gov.uk/government/organisations/companies-house'],
      },
    ],
  },
  {
    title: 'Using Hobwell',
    items: [
      { q: 'Is checking a builder on Hobwell free?', a: 'Yes, with no account.' },
      { q: 'Will the builder know I checked them?', a: 'No. We never tell a builder who looked.' },
      { q: 'Do you see the quote I check?', a: 'No. It’s read in your browser and isn’t sent to us.' },
    ],
  },
]

const strip = (html: string) => html.replace(/<[^>]+>/g, '')
const slug = (text: string) => strip(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

// "Did this answer your question?" on each answer (H2-018): anonymous, stored as question 'help-useful' with the
// question's title as the note (lib/visitor-feedback.ts), so the team can see which answers don't help.
const SCRIPT = `<script>
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-help-useful]'); if (!b) return;
    const item = b.closest('details'), row = b.parentElement;
    row.querySelectorAll('button').forEach(x => { x.disabled = true; });
    const question = item.querySelector('summary').textContent.trim();
    try { window.va && window.va('event', { name: 'Help rated', data: { answer: b.dataset.helpUseful } }); } catch {}
    try { await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'help-useful', answer: b.dataset.helpUseful, note: question }) }); } catch {}
    item.querySelector('[data-help-status]').textContent = b.dataset.helpUseful === 'yes' ? 'Thank you.' : 'Thank you. Ask us on the contact page and we’ll answer, and improve this one.';
  });
</script>`

export function helpPage() {
  const groups = GROUPS.map(
    (g, gi) => `
          <section class="stack gap-1" aria-labelledby="g${gi}">
            <h2 id="g${gi}" class="h3">${g.title}</h2>
            ${g.items
              .map(
                it => `<details class="qa-item"><summary>${it.q}</summary><p>${it.a}</p>${
                  it.source ? `<p class="small">Source: <a class="link" href="${it.source[1]}" target="_blank" rel="noopener noreferrer">${it.source[0]}<span class="sr-only"> (opens in a new tab)</span></a></p>` : ''
                }<div class="useful-row" role="group" aria-labelledby="hq${slug(it.q)}"><span class="small" id="hq${slug(it.q)}">Did this answer your question?</span><button type="button" class="plain link link-tap" data-help-useful="yes">Yes</button><button type="button" class="plain link link-tap" data-help-useful="no">No</button></div><p class="hint" role="status" data-help-status></p></details>`,
              )
              .join('')}
          </section>`,
  ).join('')

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-12 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Help with builders, deposits and company records</h1>
            <p class="lead">Answers to what homeowners ask most, from official advice. Not found yours? <a class="link" href="/contact">Ask us</a>.</p>
          </div>
          <div class="help-groups" data-faq>${groups}</div>
        </div>
      </div>
    </section>`

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: GROUPS.flatMap(g => g.items.map(it => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: strip(it.a) } }))),
  }
  return shellPage({
    title: 'Help with builders, deposits and company records | Hobwell',
    description: 'Can I get my deposit back from a builder? What if the work isn’t finished? What does strike off mean? Short answers from official advice.',
    path: '/help',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Help' }],
    body,
    jsonLd: [faq],
    scripts: SCRIPT,
  })
}
