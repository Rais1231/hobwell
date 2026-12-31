import { shellPage } from '@/lib/pages/shell'

// Accessibility statement, built from scratch in the GOV.UK statement format (Y-083), adapted for a private company:
// no public-sector enforcement paragraph; the Equality Act route instead. It says only what has been tested
// (runs/2026-12-31-legal-pages.md): automated checks on every redesigned page at phone and laptop sizes, and keyboard
// checks. No screen reader or disabled-user testing yet, and the statement says so.

const TESTED = '31 December 2026'
const ext = (href: string, label: string) => `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`

export function accessibilityPage() {
  const body = `
    <article>
      <section class="section section--short" aria-labelledby="page-title">
        <div class="container grid">
          <div class="span-8 stack gap-4">
            <header class="stack gap-2">
              <h1 id="page-title" class="h1 h1--result">Accessibility statement</h1>
              <p class="small">Updated ${TESTED}</p>
            </header>
            <p class="lead">We want everyone to be able to check a builder before they pay. This statement covers hobwell.co.uk.</p>

            <section class="stack gap-2" aria-labelledby="a1">
              <h2 id="a1" class="h2">What you should be able to do</h2>
              <ul class="ticks">
                <li>Move through pages with a keyboard, and always see where you are</li>
                <li>Zoom in up to 400% without scrolling sideways, on a computer or a phone</li>
                <li>Read all text against its background (it meets the WCAG AA contrast level)</li>
                <li>Type a quote instead of uploading a photo of it</li>
              </ul>
            </section>

            <section class="stack gap-2" aria-labelledby="a2">
              <h2 id="a2" class="h2">How accessible the site is</h2>
              <p>We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. We know of these limits:</p>
              <ul class="ticks">
                <li>We haven’t tested with screen readers or with disabled people yet, so there may be problems we don’t know about.</li>
                <li>Reading a photo or PDF of a quote can misread words. Check the text it reads, or type the quote instead.</li>
                <li>Some older pages haven’t been redesigned yet.</li>
                <li>Links to other websites, such as Companies House or the Gas Safe Register, are outside our control.</li>
              </ul>
            </section>

            <section class="stack gap-2" aria-labelledby="a3">
              <h2 id="a3" class="h2">If you can’t use part of the site</h2>
              <p>Email <a class="link" href="mailto:hello@hobwell.co.uk">hello@hobwell.co.uk</a> or message us on WhatsApp on <a class="link" href="https://wa.me/447561453337">07561 453337</a>. Tell us the page and what went wrong, and we’ll help.</p>
              <p>If you’re not happy with our reply, contact the ${ext('https://www.equalityadvisoryservice.com/', 'Equality Advisory and Support Service')}.</p>
            </section>

            <section class="stack gap-2" aria-labelledby="a4">
              <h2 id="a4" class="h2">How we tested</h2>
              <ul class="ticks">
                <li>Every redesigned page, at phone and laptop sizes, by automated checks: contrast, tap target size, headings, labels and text size</li>
                <li>Moving through pages with a keyboard</li>
                <li>Nothing scrolls sideways at 320 pixels wide, the same as 400% zoom</li>
              </ul>
              <p>We last tested on ${TESTED}. Next, we’ll test with screen readers.</p>
            </section>
          </div>
        </div>
      </section>
    </article>`
  return shellPage({
    title: 'Accessibility statement | Hobwell',
    description: 'How accessible Hobwell is, what we know doesn’t work yet, and how to get help.',
    path: '/accessibility',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Accessibility statement' }],
    body,
  })
}
