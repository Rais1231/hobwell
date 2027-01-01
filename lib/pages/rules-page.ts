import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { shellPage } from '@/lib/pages/shell'

// /rules, "How Hobwell works", built from scratch (runs/2027-01-01-rules-page.md). Evidence: Google UK suggestions
// ("how does … work for customers / for tradesmen", "is … reliable, legit, safe"). Structure: chapter 28 policy
// pages (question headings, contents links, one column) and chapter 30 (who we are, in a side card). Words: chapters
// 11 and 12. Every fact checked in the code (lib/matching.ts, lib/match-fees.ts, lib/credentials.ts,
// lib/company-watch.ts, lib/signoffs.ts, lib/check/public-report.ts) or linked to an official source.
// Section ids are kept from the old page (/rules#standard, #checks, #matching …) because other pages link to them.
// The old page (public/hobwell/rules.html) stays for rollback.

const EMAIL = 'hello@hobwell.co.uk'
const ext = (href: string, label: string, cls = 'link') =>
  `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

const SECTIONS: [string, string][] = [
  ['standard', '5 rules every business meets'],
  ['checks', 'How businesses are checked'],
  ['matching', 'Who gets your job'],
  ['blind', 'How quotes stay fair'],
  ['fees', 'What it costs'],
  ['put-right', 'After the work'],
  ['reply', 'For businesses: right to reply'],
  ['disputes', 'If something goes wrong'],
]

const section = (id: string, title: string, inner: string) => `
          <section id="${id}" class="stack gap-3 tier-block" aria-labelledby="${id}-title">
            <h2 id="${id === 'checks' ? 'checks-title' : `${id}-title`}" class="h2">${title}</h2>
            ${inner}
          </section>`

export function rulesPage() {
  const pounds = (pence: number) => '£' + pence / 100
  const fees = Object.values(MATCH_FEE_BANDS)
    .map(b => `<div><dt>${b.label}${Number.isFinite(b.upToPounds) ? ` (under £${b.upToPounds.toLocaleString('en-GB')})` : ' (£5,000 or more)'}</dt><dd>${pounds(b.pence)}</dd></div>`)
    .join('')

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">How Hobwell works</h1>
            <p class="small">Updated 1 January 2027</p>
            <p class="lead">The rules the site follows: how businesses are checked, who gets your job, what it costs, and what happens if something goes wrong.</p>
            <nav aria-label="On this page" class="stack gap-1">
              <p class="label" aria-hidden="true">On this page</p>
              <ul class="link-list inline-links">${SECTIONS.map(([id, t]) => `<li><a class="link" href="#${id}">${t}</a></li>`).join('')}</ul>
            </nav>
          </div>
${section('standard', 'The 5 rules every business meets', `
            <p>The site enforces each rule. A business that stops meeting one stops getting new jobs until it’s fixed.</p>
            <ol class="rules-list">
              <li><strong>Checked before any job.</strong> Photo ID and public liability insurance, checked by a person.</li>
              <li><strong>Qualified for the work.</strong> The right registration for jobs that need one, such as Gas Safe for a boiler.</li>
              <li><strong>A company in good standing.</strong> Limited companies are re-checked on Companies House every day.</li>
              <li><strong>Written quotes, compared fairly.</strong> No one can pay to be shown first.</li>
              <li><strong>A record customers write.</strong> Only jobs a customer signs off count.</li>
            </ol>`)}
${section('checks', 'How businesses are checked', `
            <dl class="rows rows--long">
              <div><dt>Before any job</dt><dd>A person at Hobwell checks a photo ID against the person, and confirms their public liability insurance. No job is sent until both pass.</dd></div>
              <div><dt>Jobs that need a registration</dt><dd>We work it out from the service and what you write. Gas Safe for gas work, like boilers and cookers. NICEIC, NAPIT or a similar scheme for electrics. OFTEC for oil heating, HETAS for wood burners, F-Gas for heat pumps and air conditioning. A waste carrier licence for clearances. For accountants, membership of a body such as ICAEW, ACCA or AAT, checked in its public directory.</dd></div>
              <div><dt>Grant schemes</dt><dd>When a business adds TrustMark or MCS, we check it on their public registers. Schemes such as the Boiler Upgrade Scheme ask for them.</dd></div>
              <div><dt>When something expires</dt><dd>The day insurance or a registration runs out, that business stops getting new jobs that need it. It starts again once it’s renewed and checked.</dd></div>
              <div><dt>Every day</dt><dd>We re-check limited companies on Companies House. If one is closed, being struck off, insolvent or missing from the register, it stops getting jobs at once, and we tell the business why. It starts again when the record is clear.</dd></div>
              <div><dt>Bank details</dt><dd>A business can add the account it’s paid into. We check it against a bank letter or statement. Then anyone about to pay can check an invoice’s bank details match. We never store the full account number, and we never hold or move anyone’s money.</dd></div>
            </dl>
            <p class="small">A check shows who a business is and that it’s insured and registered. It can’t promise good work. That’s what the sign-off record is for.</p>`)}
${section('matching', 'Who gets your job', `
            <dl class="rows rows--long">
              <div><dt>Only businesses that meet every rule</dt><dd>They offer the service, cover your postcode district (like HP13) and have passed every check your job needs. They also have a phone number and a payment card on file, and aren’t paused.</dd></div>
              <div><dt>Up to 3, never more</dt><dd>You get at most 3 quotes. You’re not swamped, and businesses aren’t competing with 10 others.</dd></div>
              <div><dt>Fair turns</dt><dd>The businesses sent the fewest jobs in the last 14 days go first. Ties are settled at random. No one can pay to go first, and there are no star ratings to game.</dd></div>
              <div><dt>Asked for one by name</dt><dd>If it meets the same rules, it gets your job on its own for 2 days. If it says no or doesn’t quote, your job goes to others nearby.</dd></div>
              <div><dt>No one covers it yet</dt><dd>We keep your job and try again every day for 14 days, as businesses join or pass their checks. We email you when someone can quote.</dd></div>
            </dl>`)}
${section('blind', 'How quotes stay fair', `
            <dl class="rows rows--long">
              <div><dt>No names at first</dt><dd>Quotes show as Professional A, B and C. The order is shuffled for each job, then stays the same.</dd></div>
              <div><dt>No contact details</dt><dd>Phone numbers, emails, websites and business names are taken out of quotes until you choose. The Hobwell team sees any quote where this happened.</dd></div>
              <div><dt>Facts beside each quote</dt><dd>You see the company check and which checks the business has passed.</dd></div>
              <div><dt>Choose one, or none</dt><dd>When you choose, you both get each other’s details. Nothing is booked until you do, and you never have to choose.</dd></div>
            </dl>`)}
${section('fees', 'What it costs', `
            <p><strong>Homeowners pay nothing.</strong> Businesses join and quote for free. They pay one fee only when a customer chooses them, set by the job’s size:</p>
            <dl class="rows">${fees}</dl>
            <p>If the customer never gets in touch, the business can tell us between 7 and 30 days after being chosen. We refund the fee, unless the customer has told us they’re in touch. <a class="link" href="/business#fees">Fees for businesses</a></p>`)}
${section('put-right', 'After the work: sign-off and putting things right', `
            <dl class="rows rows--long">
              <div><dt>Before work starts (optional)</dt><dd>The business shares a link and you confirm your email. The scope, price, dates and guarantee are then fixed, and only you can sign the job off.</dd></div>
              <div><dt>When it’s done</dt><dd>You answer 2 questions: did the price stay as agreed, and was the work done as agreed? 3 days after you choose a business, we also ask how it’s going.</dd></div>
              <div><dt>A problem later</dt><dd>Report it during the guarantee, and it’s dated on the job’s record. When the business fixes it, they mark it put right and you’re told. Both dates stay on the record.</dd></div>
              <div><dt>What’s public</dt><dd>Only jobs you signed off as done as agreed, or put right, count on a business’s record. They’re published only if you say yes, without names, emails or addresses.</dd></div>
              <div><dt>Private feedback</dt><dd>You and the business can each give private feedback. It’s never public and never used to block anyone. You can ask to see what we hold about you, as the law allows.</dd></div>
            </dl>
            <p>${ext('https://ico.org.uk/for-the-public/getting-copies-of-your-information-subject-access-request/', 'Your right to see your information (ICO)', 'link link-tap')}</p>`)}
${section('reply', 'For businesses: right to reply', `
            <p>Company checks come from the official record, and we don’t add opinions. If the record is wrong, it has to be corrected at Companies House. Our check updates when it is.</p>
            <p>Think a check is unfair or out of context? Write to us from the business, at ${EMAIL}: <a class="link" href="mailto:${EMAIL}?subject=${encodeURIComponent('Right to reply')}">Email your statement</a>. We’ll show your statement beside your check, word for word. If you show us a “possible match” is wrong, such as a name on the disqualified directors list, we’ll remove it.</p>`)}
${section('disputes', 'If something goes wrong', `
            <ol class="rules-list">
              <li>Email <a class="link" href="mailto:${EMAIL}">${EMAIL}</a> with your job reference. It starts HB-. A person reads every email.</li>
              <li>We can see the job’s record: the agreed scope, the sign-off and any problems. Neither side has to rely on memory.</li>
              <li>Your contract is with the business, not with Hobwell, and your consumer rights always apply. For free advice, call the Citizens Advice consumer helpline on <a class="link" href="tel:08082231133">0808 223 1133</a>.</li>
            </ol>
            <p class="notice is-serious"><strong>Smell gas or think it’s unsafe?</strong> Leave, then call the National Gas Emergency line on <a class="link" href="tel:0800111999">0800 111 999</a>, or 999.</p>`)}
          <p class="small">We update these rules when the site changes. See also <a class="link" href="/privacy">Privacy</a> and <a class="link" href="/open">In the open</a>.</p>
        </div>
        <aside class="span-4 card stack gap-3" aria-labelledby="who-title">
          <h2 id="who-title" class="h3">Who we are</h2>
          <p>Hobwell Ltd, company number 17643305, registered in England and Wales. Registered office: 84 Hughenden Road, High Wycombe, HP13 5DU.</p>
          <p>Check us the same way you’d check anyone.</p>
          <a class="link link-block" href="/check/17643305">Hobwell’s own company check</a>
          ${ext('https://find-and-update.company-information.service.gov.uk/company/17643305', 'Our Companies House record', 'link link-block')}
          <a class="link link-block" href="/contact">Contact us</a>
        </aside>
      </div>
    </section>`

  return shellPage({
    title: 'How Hobwell works: checks, quotes and fees | Hobwell',
    description: 'How businesses are checked, who gets your job, how quotes stay fair, what it costs and what happens if something goes wrong.',
    path: '/rules',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'How Hobwell works' }],
    body,
  })
}
