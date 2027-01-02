import { shellPage } from '@/lib/pages/shell'

// /brief on the new design (runs/2026-12-31-brief-rebuild.md). Behaviour is unchanged: the page's script moved to
// public/hobwell/brief.js, and every element it uses keeps its id here. The old page (public/hobwell/brief.html) stays
// for rollback. Built from chapter 28 (form and tool pages), chapter 7 (forms), chapter 29 (what homeowners are told)
// and chapter 30's weak points: one main action (Send), the brief first, the extras quieter.
// Corrected on the way: the old page said Hobwell can hold money until a job is done. It can't and doesn't
// (lib/bank-check.ts, lib/pages/pay.ts), so that line is gone; the bank-details check it sat next to stays.

export function briefPage() {
  const body = `
    <!-- The dark top band every main page opens with (V-052, B-045; runs/2027-01-01-brief-design.md). -->
    <section class="section section--short dark" aria-labelledby="brief-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <ol class="brief-steps" aria-label="Your progress">
            <li id="step-describe"><button type="button" class="plain link link-tap" data-edit>1. Describe the job</button></li>
            <li id="step-review" aria-current="step">2. Check it</li>
            <li id="step-submit">3. Send</li>
          </ol>
          <h1 id="brief-title" class="h1 h1--result">Check your brief, then send it</h1>
          <p id="brief-lead" class="lead" data-hide-when-sent>Check it reads right, then send it. Up to 3 local professionals whose ID and insurance Hobwell has checked will quote. Free, and nothing is booked until you choose.</p>
          <p id="referral-note" class="notice is-clear" hidden><span></span></p>
          <p id="draft-line" class="small" data-hide-when-sent><span id="save-indicator">Private draft, saved in this tab</span>. <a class="link" href="#send">Go to Send</a></p>
        </div>
      </div>
    </section>

    <div data-hide-when-sent>
    <section id="brief-start" class="section section--short" aria-labelledby="brief-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p>A short title, your postcode district and what needs doing. It’s fine not to know everything: the professionals ask if they need more.</p>
          <div class="result-actions">
            <button type="button" class="btn btn-main" data-edit>Describe your job</button>
            <button type="button" class="plain link" data-example>See an example brief</button>
          </div>
        </div>
      </div>
    </section>
    <section id="starters" class="section section--short" aria-labelledby="starters-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <div id="starters-head" class="stack gap-1">
            <p id="starters-title" class="h3">Start from a common job</p>
            <p class="small">Typical UK prices. The professionals quote the real price.</p>
          </div>
          <div id="starters-list" class="chip-row"></div>
          <div class="field">
            <label id="starters-more-label" for="starters-more">More jobs</label>
            <select id="starters-more"></select>
          </div>
        </div>
      </div>
    </section>
    </div>

    <div id="brief-view">
      <section class="section section--short" aria-labelledby="brief-heading">
        <div class="container grid top">
          <div class="span-7 stack gap-3">
            <h2 id="brief-heading" class="h2">Your job</h2>
            <div><button type="button" class="btn btn-secondary btn-sm" data-edit>Edit the job</button></div>
            <p id="example-note" class="notice is-ask" hidden>This is an example brief. Use Edit the job to describe yours, or start from a common job above.</p>
            <article id="brief-paper" class="brief-paper stack gap-3">
              <p class="small"><span data-view="service">Plumbing</span> · <span id="brief-author">written by you</span></p>
              <h3 data-view="title" class="h3">Repair a dripping kitchen tap</h3>
              <dl class="rows">
                <div><dt>Where</dt><dd data-view="location">HP13 · High Wycombe</dd></div>
                <div><dt>When</dt><dd data-view="timing">Within a week, if possible</dd></div>
              </dl>
              <section class="stack gap-1"><h4 class="h4">What needs doing</h4><p data-view="job" class="pre-line"></p></section>
              <section class="stack gap-1"><h4 class="h4">Scope and materials</h4><p data-view="scope" class="pre-line"></p></section>
              <section class="stack gap-1"><h4 class="h4">Access and useful details</h4><p data-view="access" class="pre-line"></p></section>
              <section class="stack gap-1"><h4 class="h4">Still to be agreed</h4><p data-view="agreement" class="pre-line"></p></section>
              <p class="small">Only your postcode district is shown, never your address. This is a starting point for quotes, not a booking or a diagnosis.</p>
            </article>
            <p class="small">Nothing is sent until you press Send.</p>

            <div class="tier-block stack gap-2">
              <h3 class="h3">Before you send</h3>
              <p>Check it describes the job, the place and timing are right, and there are no door codes or private details in it.</p>
            </div>
            <p id="storage-note" class="small">Saved in this tab only. Download a copy to keep it.</p>
          </div>

          <aside id="send" class="span-5 send-panel stack gap-3" aria-labelledby="send-title">
            <h2 id="send-title" class="h2">Send it</h2>
            <p>Hobwell checks your brief and sends it to up to 3 checked professionals near you.</p>
            <ul class="ticks ticks--done">
              <li>Each match shows the company’s official record, so you know who you’re dealing with.</li>
              <li>Only the professional you choose gets your number and address.</li>
              <li>Afterwards we ask how it went, so problems get put right.</li>
            </ul>
            <p class="small"><strong>Hobwell never holds your money.</strong> You pay the professional directly.</p>

            <div class="stack gap-1">
              <h3 class="h4">How Hobwell is paid</h3>
              <p id="fee-estimate"></p>
              <a class="link link-tap" href="/business#fees">All Hobwell fees</a>
            </div>

            <div class="field">
              <label for="media-files">Photos or a short video (optional)</label>
              <p id="media-help" class="hint">Up to 6, 50 MB each. Only the professionals matched to this job see them, and they’re deleted after 4 months. Leave out people and paperwork.</p>
              <input id="media-files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm" aria-describedby="media-help">
              <p id="media-status" class="hint" role="status"></p>
            </div>

            <label class="check-row"><input id="remedial" type="checkbox"> <span>This is putting right someone else’s work. Professionals see that before they quote.</span></label>

            <div id="contact-fields" class="stack gap-3 tier-block">
              <div id="send-postcode-field" class="field" hidden>
                <label for="send-postcode">Your postcode district</label>
                <p id="send-postcode-hint" class="hint">The first part of your postcode, like HP13. It’s how we find professionals nearby.</p>
                <p id="send-postcode-error" class="error" role="alert">Error: add your postcode district, like HP13, to send the job</p>
                <input id="send-postcode" class="input-short" maxlength="8" autocomplete="postal-code" autocapitalize="characters" spellcheck="false" aria-describedby="send-postcode-hint send-postcode-error">
              </div>
              <p class="small">Only the professional you choose sees these.</p>
              <div class="field">
                <label for="contact-phone">Your phone number</label>
                <input id="contact-phone" type="tel" autocomplete="tel" maxlength="20">
                <label id="whatsapp-optin-row" class="check-row" hidden><input id="whatsapp-optin" type="checkbox"> <span>Also tell me on WhatsApp when quotes arrive, if it’s a UK mobile. Reply STOP any time.</span></label>
              </div>
              <div class="field">
                <label for="contact-address">Full address (optional)</label>
                <input id="contact-address" type="text" autocomplete="street-address" maxlength="200">
              </div>
            </div>

            <div id="account-fields" class="stack gap-3 tier-block" hidden>
              <div class="stack gap-1">
                <h3 class="h4">Create your free account to send it</h3>
                <p class="small">So you can see quotes and choose one. Your job is sent as soon as the account is made. <a class="link" href="/sign-in?next=%2Fbrief">I already have an account</a></p>
              </div>
              <div class="field"><label for="account-name">Your name</label><input id="account-name" type="text" autocomplete="name" maxlength="100"></div>
              <div class="field"><label for="account-email">Email</label><input id="account-email" type="email" autocomplete="email" inputmode="email" maxlength="254"></div>
              <div class="field">
                <label for="account-password">Create a password</label>
                <p id="account-password-help" class="hint">At least 8 characters.</p>
                <div class="password-row">
                  <input id="account-password" type="password" autocomplete="new-password" minlength="8" maxlength="128" aria-describedby="account-password-help">
                  <button type="button" id="account-password-toggle" class="btn btn-secondary btn-sm" aria-pressed="false" aria-controls="account-password">Show password</button>
                </div>
              </div>
              <div class="hp-field" aria-hidden="true"><label for="account-website">Leave this empty</label><input id="account-website" type="text" tabindex="-1" autocomplete="off"></div>
            </div>

            <button id="submit-button" type="button" class="btn btn-main"><span id="submit-label">Send to Hobwell</span></button>
            <p id="submit-status" class="hint" role="status">You’ll see the quotes before anything is booked.</p>

            <div class="stack gap-1 tier-block">
              <h3 class="h4">Or keep it yourself</h3>
              <ul class="link-list">
                <li><button id="copy-button" type="button" class="plain link link-tap"><span id="copy-label">Copy my brief</span></button></li>
                <li><button id="email-button" type="button" class="plain link link-tap">Share by email</button></li>
                <li><button id="download-button" type="button" class="plain link link-tap">Download as a text file</button></li>
                <li><button id="print-button" type="button" class="plain link link-tap">Print or save as PDF</button></li>
              </ul>
              <button id="export-button" type="button" class="plain" aria-controls="export-options" aria-expanded="false" hidden>More ways to save</button>
              <div id="export-options" hidden></div>
            </div>
          </aside>
        </div>
      </section>
    </div>

    <section id="submitted" class="section section--short" tabindex="-1" aria-labelledby="submitted-title" hidden>
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <p><span class="badge is-clear" id="submitted-badge">Brief sent</span></p>
          <h2 id="submitted-title" class="h2">Thanks. Here’s what happens next.</h2>
          <p>Your reference is <strong id="submitted-ref" class="tabular"></strong>. Keep it in case you contact us about this job.</p>
          <ol class="steps-list">
            <li><strong id="submitted-state">Sent.</strong> <span id="submitted-sent">Done.</span></li>
            <li><strong>Only checked professionals see it.</strong> Up to 3 nearby, checked for this kind of work, see the brief and your postcode district. Never your name, number or address.</li>
            <li><strong>Compare quotes.</strong> They arrive on your jobs page, each with the company’s record beside it. Choose one, or none.</li>
            <li><strong>Get in touch.</strong> When you choose, you both get each other’s details. You pay Hobwell nothing.</li>
            <li><strong>Tell us how it went.</strong> A few days later we ask if the job went ahead, so problems get put right.</li>
            <li><strong>Before you pay.</strong> You can check an invoice’s bank details against the account Hobwell has checked, if the business has added one. <a class="link" href="/guides/check-builder-bank-details-before-paying">Why it matters</a></li>
            <li><strong>Keep the paperwork.</strong> When it’s done, you sign it off and keep any certificates in your <a class="link" href="/guides/paperwork-to-keep-for-home-work">Home Work Pack</a>.</li>
          </ol>
          <p id="submitted-unmatched" class="notice is-ask" hidden></p>
          <div class="stack gap-3">
            <a class="btn btn-main" href="/jobs">Go to your jobs</a>
            <p class="small">We’ll email you when the first quote comes in.</p>
          </div>

          <div id="invite-box" class="stack gap-2 tier-block" hidden>
            <h3 class="h4">Have a business in mind?</h3>
            <p>Send them this link. If they join and pass Hobwell’s ID and insurance checks within 2 weeks, your job goes to them too. We never contact businesses for you.</p>
            <div class="qc-actions">
              <a id="invite-whatsapp" class="btn btn-secondary" href="https://wa.me/" target="_blank" rel="noopener noreferrer">Send on WhatsApp<span class="sr-only"> (opens WhatsApp)</span></a>
            </div>
            <ul class="link-list inline-links">
              <li><a id="invite-email" class="link" href="mailto:">Email it</a></li>
              <li><button type="button" id="invite-copy" class="plain link link-tap"><span>Copy link</span></button></li>
            </ul>
            <h3 class="h4">Asking in a local Facebook or Nextdoor group?</h3>
            <p>Post this instead of your number. Trades who want the job get checked on Hobwell first, so you only hear from checked people. It never includes your name, number or address.</p>
            <p id="group-post" class="pre-line quote-box"></p>
            <div><button type="button" id="group-copy" class="plain link link-tap"><span>Copy post</span></button></div>
          </div>

          <div id="scaffold-box" class="stack gap-2 tier-block" hidden>
            <h3 class="h4">Will this need scaffolding?</h3>
            <p>While it’s up, neighbours who need roof, chimney or gutter work could have theirs done too and share the cost. Tell them with a note through the door or a message in your street’s group. Your name and address are never on either.</p>
            <ul class="link-list inline-links">
              <li><a id="scaffold-notes" class="link" href="/neighbour-notes" target="_blank" rel="noopener">Print notes for neighbours<span class="sr-only"> (opens in a new tab)</span></a></li>
              <li><button type="button" id="scaffold-copy" class="plain link link-tap"><span>Copy a message for your street</span></button></li>
            </ul>
          </div>

          <p id="submitted-support" class="small tier-block">Self-employed or starting a business? <a class="link" href="/business#grow">See how Hobwell can help</a></p>

          <ul class="link-list inline-links tier-block">
            <li><button id="back-to-brief" type="button" class="plain link link-tap">Back to my brief</button></li>
            <li><a class="link" href="/help#briefs">How briefs work</a></li>
          </ul>
        </div>
      </div>
    </section>

    <section id="next-steps" class="section section--quiet" aria-labelledby="next-heading">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="next-heading" class="h3">How it works</h2>
          <ol class="steps-list">
            <li><strong>Send your brief.</strong> In your own words. Your name, number and address stay private.</li>
            <li><strong>Compare up to 3 quotes.</strong> Only nearby professionals with ID, insurance and registrations checked can quote, chosen by fixed rules, never payment.</li>
            <li><strong>Pay them directly.</strong> Hobwell never holds your money. Afterwards, say how it went.</li>
          </ol>
          <p>Free for you. The professional you choose pays Hobwell one fixed fee, never a share of your job. If no checked professional covers your area yet, you’ll see that as soon as you send, and we keep looking for 2 weeks. <a class="link" href="/rules#matching">Exactly how jobs are shared</a></p>
          <button id="questions-button" type="button" class="plain link link-tap" aria-expanded="false" aria-controls="questions-content">What should I ask before agreeing to the work?</button>
          <div id="questions-content" class="hidden">
            <ul class="ticks">
              <li>What’s included, and what would cost extra?</li>
              <li>Does the price include materials, travel and VAT?</li>
              <li>Will you ask before doing any extra work?</li>
              <li>What experience and insurance do you have for this?</li>
            </ul>
          </div>
          <ul class="link-list inline-links">
            <li><a class="link" href="/business#grow">Running a business, or starting one? See how Hobwell can help</a></li>
            <li><a class="link" href="/guides">Guides for other jobs</a></li>
          </ul>
        </div>
      </div>
    </section>

    <dialog id="editor" class="brief-dialog" aria-labelledby="editor-title">
      <form id="edit-form" class="stack gap-3" novalidate>
        <div class="brief-head">
          <div><h2 id="editor-title" class="h2">Describe the job</h2></div>
          <button type="button" class="btn btn-secondary btn-sm" data-close>Close the editor</button>
        </div>
        <p>Change anything that doesn’t fit. It’s fine not to know everything. Leave out passwords, door codes and private details.</p>
        <div class="field">
          <span id="service-label" class="field-label">Type of work</span>
          <p class="error" id="service-error">Error: choose the type of work, so the right trades see it.</p>
          <div class="menu-field">
            <button type="button" id="service-button" class="select-btn" aria-labelledby="service-label service-value" aria-describedby="service-error" aria-expanded="false" aria-controls="service-options"><span id="service-value">Plumbing</span></button>
            <div id="service-options" class="option-panel hidden"></div>
          </div>
        </div>
        <div class="field">
          <span id="timing-label" class="field-label">When</span>
          <div class="menu-field">
            <button type="button" id="timing-button" class="select-btn" aria-labelledby="timing-label timing-value" aria-expanded="false" aria-controls="timing-options"><span id="timing-value">Within a week, if possible</span></button>
            <div id="timing-options" class="option-panel hidden"></div>
          </div>
        </div>
        <div class="field"><label for="field-title">A short title for the job</label><input id="field-title" required maxlength="120"></div>
        <div class="field">
          <label for="field-location">Postcode district</label>
          <p id="field-location-hint" class="hint">The first part of your postcode, like HP13. It’s how we find professionals nearby.</p>
          <p id="field-location-error" class="error" role="alert">Error: add your postcode district, like HP13, to send the job</p>
          <input id="field-location" maxlength="100" aria-describedby="field-location-hint field-location-error">
        </div>
        <div class="field">
          <label for="field-job">What needs doing?</label>
          <p class="hint"><label class="link photo-pick">Write it from a photo<input id="photo-draft" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only"></label></p>
          <p id="photo-draft-status" class="hint" role="status" aria-live="polite"></p>
          <textarea id="field-job" required minlength="10" rows="4"></textarea>
        </div>
        <div class="field">
          <label for="field-scope">Scope and materials (optional)</label>
          <p id="field-scope-hint" class="hint">Sizes, quantities, parts you’ve already bought.</p>
          <textarea id="field-scope" rows="3" aria-describedby="field-scope-hint"></textarea>
        </div>
        <div class="field">
          <label for="field-access">Access and useful details (optional)</label>
          <p id="field-access-hint" class="hint">Parking, stairs, the best times to visit.</p>
          <textarea id="field-access" rows="3" aria-describedby="field-access-hint"></textarea>
        </div>
        <div class="field"><label for="field-agreement">Still to be agreed (optional)</label><textarea id="field-agreement" rows="3"></textarea></div>
        <div class="qc-actions">
          <button type="submit" class="btn btn-main">Save changes</button>
          <button type="button" class="plain link link-tap" data-close>Cancel</button>
        </div>
      </form>
    </dialog>

    <dialog id="copy-dialog" class="brief-dialog" aria-labelledby="copy-title">
      <div class="stack gap-2">
        <div class="brief-head"><div><h2 id="copy-title" class="h3">Your brief, ready to copy</h2></div><button id="close-copy" type="button" class="btn btn-secondary btn-sm">Close this box</button></div>
        <p>Copying isn’t available here. Select the text below and copy it.</p>
        <textarea id="copy-text" readonly rows="12" aria-label="Your brief"></textarea>
      </div>
    </dialog>

    <div id="toast" class="toast hidden" role="status" aria-live="polite"><p id="toast-text"></p></div>`

  return shellPage({
    title: 'Get up to 3 quotes from checked local trades | Hobwell',
    description: 'Describe the job in your own words and up to 3 local professionals whose ID and insurance Hobwell has checked will quote. Free, private, nothing booked until you choose.',
    path: '/brief',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Your brief' }],
    body,
    scripts: `<script src="/hobwell/quote-jobs.js?v=cda7ce55"></script>
  <script src="/hobwell/standard-briefs.js?v=7a4635ed"></script>
  <script src="/hobwell/brief.js?v=87961ed5"></script>`,
  })
}
