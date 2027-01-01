import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { shellPage } from '@/lib/pages/shell'

// /open, "Hobwell in the open", built from scratch (runs/2027-01-01-open-page.md). Evidence: Google UK suggestions
// ("how does … make money", "is … free for customers", "is … legit / worth it"), so money comes first. Structure:
// chapter 28 (question headings, contents links, one column). Words: chapters 11 and 12. Facts checked in the code:
// lib/match-fees.ts, lib/matching.ts, lib/open-standard.ts (openTrades: opt-in, not blocked, no contact details),
// app/api/account/export, lib/auth.ts deleteUser; the repository is public (checked 1 Jan 2027) under the AGPL.
// Section ids #matching, #fees and #data are kept from the old page (public/hobwell/open.html, kept for rollback).

const REPO = 'https://github.com/Rais1231/hobwell'
const ext = (href: string, label: string, cls = 'link') =>
  `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

const SECTIONS: [string, string][] = [
  ['fees', 'How Hobwell makes money'],
  ['promises', 'What we’ll never do'],
  ['matching', 'Who gets your job'],
  ['code', 'Our code is public'],
  ['data', 'Open data'],
  ['your-data', 'Your data'],
]

const section = (id: string, title: string, inner: string) => `
          <section id="${id}" class="stack gap-3 tier-block" aria-labelledby="${id}-title">
            <h2 id="${id}-title" class="h2">${title}</h2>
            ${inner}
          </section>`

export function openPage() {
  const pounds = (pence: number) => '£' + pence / 100
  const fees = Object.values(MATCH_FEE_BANDS)
    .map(b => `<div><dt>${b.label}${Number.isFinite(b.upToPounds) ? ` (under £${b.upToPounds.toLocaleString('en-GB')})` : ' (£5,000 or more)'}</dt><dd>${pounds(b.pence)}</dd></div>`)
    .join('')

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Hobwell in the open</h1>
            <p class="small">Updated 1 January 2027</p>
            <p class="lead">How we make money, the rules we follow, and how you can check each one yourself.</p>
            <nav aria-label="On this page" class="stack gap-1">
              <p class="label" aria-hidden="true">On this page</p>
              <ul class="link-list inline-links">${SECTIONS.map(([id, t]) => `<li><a class="link" href="#${id}">${t}</a></li>`).join('')}</ul>
            </nav>
          </div>
${section('fees', 'How Hobwell makes money', `
            <p><strong>Homeowners pay nothing.</strong> Businesses join and quote for free. When a customer chooses one, it pays one fixed fee, set by the job’s size. Never a share of the job.</p>
            <dl class="rows">${fees}</dl>
            <p>If the customer never gets in touch, the business gets the fee back. <a class="link" href="/rules#fees">How refunds work</a></p>`)}
${section('promises', 'What we’ll never do', `
            <dl class="rows rows--long">
              <div><dt>Sell a better place</dt><dd>Paying more never changes who gets a job. There’s nothing to pay for a higher place.</dd></div>
              <div><dt>Hold your money</dt><dd>You pay the business directly. Money never passes through Hobwell.</dd></div>
              <div><dt>Take a cut of the job</dt><dd>The fee is fixed by the job’s size, whatever the final price.</dd></div>
              <div><dt>Lock you in</dt><dd>Once you choose a business, you both have each other’s details. Book them again directly, any time. We don’t charge for work we didn’t arrange.</dd></div>
              <div><dt>Judge by the sales pitch</dt><dd>Quotes show without names until you choose, beside each business’s checks.</dd></div>
            </dl>
            <p><a class="link link-tap" href="/rules#blind">How quotes stay fair</a></p>`)}
${section('matching', 'Who gets your job', `
            <p>The same rules for everyone, in this order:</p>
            <ol class="rules-list">
              <li>They offer the service and cover your postcode district.</li>
              <li>Their ID and insurance are checked and in date, plus any registration the job needs, like Gas Safe for gas work. Limited companies must be active on Companies House, checked every day.</li>
              <li>They’re taking work, with a phone number on their account.</li>
              <li>Of everyone who qualifies, the 3 sent the fewest jobs in the last 2 weeks. Ties are settled at random.</li>
            </ol>
            <p>${ext(`${REPO}/blob/main/docs/how-matching-works.md`, 'Read each rule beside the code that runs it', 'link link-tap')}</p>`)}
${section('code', 'Our code is public', `
            <p>Anyone can read every line of the code that runs Hobwell, to check there’s no hidden pay-to-rank or skimming. It’s licensed under the GNU AGPL: you can copy it and run your own version, as long as you share your changes too.</p>
            <p>If Hobwell ever stopped being honest, anyone could run an honest copy.</p>
            <p>${ext(REPO, 'Read our code on GitHub', 'link link-tap')}</p>`)}
${section('data', 'Open data', `
            <p>Local trades directories work better as a shared standard than as one company’s walled garden. Anyone, such as a local trade guild or an honest rival, can reuse this feed.</p>
            <dl class="rows rows--long">
              <div><dt>Feed</dt><dd><a class="link link-tap" href="/api/open/v1/trades">hobwell.co.uk/api/open/v1/trades</a></dd></div>
              <div><dt>Format</dt><dd><a class="link link-tap" href="/api/open/v1/schema">hobwell.co.uk/api/open/v1/schema</a></dd></div>
              <div><dt>Licence</dt><dd>CC BY 4.0: reuse it freely, crediting Hobwell.</dd></div>
              <div><dt>Who’s in it</dt><dd>Only checked businesses that chose to be listed. It shows their name, trade, areas, company number and checks. Never a phone number, email or address.</dd></div>
            </dl>
            <p>${ext(`${REPO}/blob/main/docs/open-standard.md`, 'Read the standard, and how to publish your own feed', 'link link-tap')}</p>`)}
${section('your-data', 'Your data', `
            <p>Download everything we hold about you, or delete your account, from your account page. Deleting asks for your password, and can’t be undone.</p>
            <ul class="link-list"><li><a class="link link-block" href="/account">Your account</a></li><li><a class="link link-block" href="/privacy">How we use your information</a></li></ul>`)}
          <p class="small">See the full rules in <a class="link" href="/rules">How Hobwell works</a>.</p>
        </div>
      </div>
    </section>`

  return shellPage({
    title: 'Hobwell in the open: how we make money and stay fair | Hobwell',
    description: 'How Hobwell makes money, what we’ll never do, who gets your job, and the public code and open data you can check.',
    path: '/open',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'In the open' }],
    body,
  })
}
