import { shellPage } from '@/lib/pages/shell'

// Privacy and cookies, built from scratch (runs/2026-12-31-legal-pages.md). ICO "layered" notice (Y-081): a summary
// first, then the detail. Every fact is read from the code (named in the run record), not from the old notice, which
// is out of date. Items only Rais or a solicitor can decide (lawful bases, ICO registration) are listed in the run
// record as open and must be confirmed before this replaces /privacy.

const UPDATED = '31 December 2026'
const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

const SUMMARY: [string, string][] = [
  ['Checking a company', 'No account needed. We don’t tell the company. We count checks anonymously.'],
  ['Checking a quote', 'Read in your browser. Your quote isn’t sent to us.'],
  ['An account', 'Your name, email and what you save. Delete it at any time.'],
  ['Posting a job', 'Matched trades see the job and area, not your contact details, until you accept a quote.'],
  ['Cookies', 'Only what’s needed to sign in, unless you accept advertising cookies.'],
]

const DETAIL: { q: string; body: string }[] = [
  {
    q: 'Who we are',
    body: '<p>Hobwell Ltd, company 17643305, 84 Hughenden Road, High Wycombe, HP13 5DU. We decide how your information is used. Email <a class="link" href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a> about anything on this page.</p>',
  },
  {
    q: 'When you check a company',
    body: '<p>You don’t need an account, and we never tell the company who checked it. To learn which companies people check, we store a code made from your connection that changes every month. It isn’t your IP address and can’t identify you. We delete it after 31 days.</p>',
  },
  {
    q: 'When you check a quote',
    body: '<p>The quote checker reads your text, photo or PDF in your browser. Your quote isn’t sent to us. If you choose to tell us we missed something, we receive only your note and which checks came up.</p>',
  },
  {
    q: 'When you watch a company',
    body: '<p>We store your email and the company you’re watching, so we can email you if its record changes. Every email has a link to stop.</p>',
  },
  {
    q: 'When you create an account',
    body: '<p>We store your name, email, password (scrambled so no one can read it) and what you save. You stay signed in for 60 days after your last visit. Delete your account from your account page: it removes your saved companies, jobs and helpers.</p>',
  },
  {
    q: 'When you post a job',
    body: '<p>We store the job and your contact details to match you with up to 3 checked trades. They see the job and your area, such as a postcode district, but not your name, email or phone number until you accept their quote.</p><p>Photos and videos are stored privately, seen only by you and the matched trades, and deleted 120 days after you post the job.</p>',
  },
  {
    q: 'Payments',
    body: '<p>You pay trades directly: we never hold money for a job. Trades pay their fees through Stripe. We never see or store full card numbers.</p>',
  },
  {
    q: 'Cookies and similar storage',
    body: `<ul class="ticks">
        <li><strong>Signing in:</strong> a cookie that keeps you signed in. Needed, so we don’t ask.</li>
        <li><strong>Your progress and choices:</strong> stored on your device only, such as which checks you’ve done and your cookie choice.</li>
        <li><strong>Measuring visits:</strong> Vercel Web Analytics counts page views without cookies.</li>
        <li><strong>Advertising, only if you accept:</strong> the Meta Pixel, to see if our adverts work. Nothing loads from Meta until you press Accept. It never runs on pages whose address gives access to something private.</li>
      </ul>
      <div><button type="button" class="btn btn-secondary" data-cookie-settings>Change your cookie choice</button></div>`,
  },
  {
    q: 'Who else handles your information',
    body: '<p>Companies that run parts of Hobwell for us, under contract: Vercel (hosting, file storage, visit counts), Neon (database), Resend (email) and Stripe (trade payments). Meta only if you accept advertising cookies, or if you message us on WhatsApp. We don’t sell your information.</p>',
  },
  {
    q: 'Your rights',
    body: `<p>You can ask to see, correct or delete your information, or object to how we use it. Email us and we’ll reply within a month. If you’re unhappy with our answer, you can complain to the ${ext('https://ico.org.uk/make-a-complaint/', 'Information Commissioner’s Office')}.</p>`,
  },
]

export function privacyPage() {
  const body = `
    <article>
      <section class="section section--short" aria-labelledby="page-title">
        <div class="container grid">
          <div class="span-8 stack gap-4">
            <header class="stack gap-2">
              <h1 id="page-title" class="h1 h1--result">Privacy and cookies</h1>
              <p class="small">Updated ${UPDATED}</p>
            </header>
            <section class="stack gap-2" aria-labelledby="summary-title">
              <h2 id="summary-title" class="h2">In short</h2>
              <dl class="rows summary-rows">${SUMMARY.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
            </section>
            ${DETAIL.map((d, i) => `<section class="stack gap-2" aria-labelledby="p${i}"><h2 id="p${i}" class="h3">${d.q}</h2>${d.body}</section>`).join('')}
          </div>
        </div>
      </section>
    </article>`
  return shellPage({
    title: 'Privacy and cookies | Hobwell',
    description: 'What Hobwell does with your information, in plain English: checks, quotes, accounts, jobs and cookies.',
    path: '/privacy',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Privacy and cookies' }],
    body,
  })
}
