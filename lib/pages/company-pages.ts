import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { shellPage } from '@/lib/pages/shell'

// Contact and about, built from scratch (runs/2026-12-31-contact-about-rebuild.md). Structure from chapter 28
// (Y-053 to Y-064) and chapter 25 (H2-003 to H2-008, H2-071 to H2-078); words from chapters 11 and 12; facts from
// the code (fees: lib/match-fees.ts) or official sources. Nothing is carried over from the old pages.

const WHATSAPP = 'https://wa.me/447561453337'
const EMAIL = 'hello@hobwell.co.uk'
const mail = (subject: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`
const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`
const page = (path: string, title: string, description: string, crumb: string, body: string) =>
  shellPage({ title, description, path, noindex: true, crumbs: [{ label: 'Home', href: '/' }, { label: crumb }], body })

export function contactPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Contact Hobwell</h1>
            <p class="lead">Ask about a check, report a mistake or tell us what went wrong.</p>
          </div>

          <div class="stack gap-2">
            <h2 class="h3">Most people asking us want to know</h2>
            <ul class="link-list">
              <li><a class="link" href="/help#g0">Can I get my deposit back from a builder?</a></li>
              <li><a class="link" href="/help#g1">What can I do if the work isn’t finished?</a></li>
              <li><a class="link" href="/help#g2">How do I report a builder?</a></li>
            </ul>
          </div>

          <div class="stack gap-2">
            <h2 class="h2">Message us</h2>
            <dl class="rows contact-rows">
              <div><dt>WhatsApp</dt><dd><a class="link link-block" href="${WHATSAPP}">07561 453337</a><span class="row-note">Best for sending a photo of a quote</span></dd></div>
              <div><dt>Email</dt><dd><a class="link link-block" href="mailto:${EMAIL}">${EMAIL}</a><span class="row-note">Best for longer questions</span></dd></div>
            </dl>
            <p class="small">We only use your message to reply. <a class="link" href="/privacy">Privacy</a></p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="fix-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="fix-title" class="h2">Is a check wrong?</h2>
          <p>Tell us the company number and what looks wrong. We’ll compare it with the official record and correct our check if it’s wrong. Companies can ask too.</p>
          <div><a class="btn btn-secondary" href="${mail('Correction to a company check')}">Report a mistake</a></div>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="help-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="help-title" class="h2">Lost money, or a dispute with a builder?</h2>
          <p>We can’t take action against a builder. These can:</p>
          <ul class="ticks ticks--done">
            <li><strong>Your bank or card company,</strong> straight away, if you’ve paid by card or transfer.</li>
            <li>${ext('https://www.actionfraud.police.uk/', 'Action Fraud')} on 0300 123 2040, if you think it’s fraud.</li>
            <li>${ext('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice consumer helpline')} on 0808 223 1133, for your rights. They pass reports to Trading Standards.</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="complain-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="complain-title" class="h3">Unhappy with Hobwell?</h2>
          <p>Email us with “Complaint” in the subject and what happened. If we can’t put it right, Citizens Advice can tell you what to do next.</p>
          <div><a class="link link-block" href="${mail('Complaint')}">Make a complaint</a></div>
        </div>
      </div>
    </section>`
  return page('/contact', 'Contact Hobwell | Hobwell', 'Ask about a check, report a mistake or make a complaint, by WhatsApp or email. Plus who to call if you’ve lost money to a builder.', 'Contact', body)
}

export function aboutPage() {
  const pounds = (pence: number) => '£' + pence / 100
  const bands = Object.values(MATCH_FEE_BANDS)
  const rows = bands
    .map(b => `<div><dt>${b.label}${Number.isFinite(b.upToPounds) ? ` (under £${b.upToPounds.toLocaleString('en-GB')})` : ''}</dt><dd>${pounds(b.pence)}</dd></div>`)
    .join('')
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid top">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">About Hobwell</h1>
            <p class="lead">Hobwell checks builders’ official records for free, so homeowners know who they’re paying.</p>
          </div>

          <div class="stack gap-2">
            <h2 class="h2">Who runs it</h2>
            <p>Rais Latif, in High Wycombe. He started Hobwell because hiring a builder was messy, and so was being one.</p>
          </div>

          <div class="stack gap-2">
            <h2 class="h2">How it’s paid for</h2>
            <p>Checks are free. Builders who join Hobwell pay a fee when they’re matched with a customer’s job, set by the job’s size:</p>
            <dl class="rows">${rows}</dl>
          </div>

          <div class="stack gap-2">
            <h2 class="h2">What we don’t do</h2>
            <ul class="ticks ticks--done">
              <li>We don’t hold your money. You pay the builder.</li>
              <li>We don’t tell a builder who checked them.</li>
              <li>We don’t change what the official record says. Every check links to it.</li>
              <li>We’re not part of Companies House or the government.</li>
            </ul>
          </div>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="co-title">
          <h2 id="co-title" class="h3">Check us too</h2>
          <p>Hobwell Ltd, company number 17643305, registered in England and Wales.</p>
          <a class="link link-block" href="/check/17643305">Hobwell’s own company check</a>
          <a class="link link-block" href="/contact">Contact us</a>
        </aside>
      </div>
    </section>`
  return page('/about', 'About Hobwell | Hobwell', 'Who runs Hobwell, how it’s paid for and what it doesn’t do. Free builder checks from official records.', 'About', body)
}
