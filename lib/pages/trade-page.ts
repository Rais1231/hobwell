import { shellPage } from '@/lib/pages/shell'

// The trade dashboard on the new design (runs/2027-01-01-trade-dashboard.md). Every feature, field, message and
// element ID of the old page (public/hobwell/trade.html, kept for rollback) is carried over; the behaviour is the old
// script, moved unchanged to public/hobwell/trade-new.js with only its generated HTML translated to this design.
// Order (journey walk, chapter 36 GJ-026): jobs first for working trades, then "Get ready for jobs" (ID and
// insurance, step 2 of joining) and "Match fees" (the card, step 3), as /business promises.

const TRADES = ['Plumbing', 'Heating & boilers', 'Electrical', 'Carpentry & joinery', 'Building', 'Roofing', 'Plastering', 'Painting & decorating', 'Tiling & flooring', 'Windows & glazing', 'Scaffolding', 'Gardening & landscaping', 'Handyman', 'Locksmith', 'Cleaning', 'Other']
const esc = (s: string) => s.replace(/&/g, '&amp;')

const copyButton = (target: string, label = 'Copy', icon = 'copy') =>
  `<button type="button" class="btn btn-secondary btn-sm" data-copy="${target}"><i data-lucide="${icon}"></i>${label}</button>`

const switchRow = (title: string, note: string, attrs: string, extra = '') => `
            <div class="row-between divider">
              <span class="min-w-0"><span class="block"${extra}>${title}</span><span class="block small">${note}</span></span>
              <button type="button" role="switch" ${attrs} class="hb-switch"><span></span></button>
            </div>`

export function tradePage() {
  const body = `
    <section class="section section--short" aria-label="Your trade dashboard">
      <div class="container grid">
        <div class="span-8 stack gap-6 dash">
          <p id="trade-loading" role="status" class="lead">Opening your dashboard…</p>

          <section id="trade-setup" hidden aria-labelledby="setup-title" class="stack gap-3">
            <p class="small">For your business</p>
            <h1 id="setup-title" class="h1 h1--result">Set up your trade dashboard</h1>
            <p class="lead">Two details and you’re in. Your homeowner account keeps working as it is.</p>
            <form id="setup-form" class="stack gap-3" novalidate>
              <div class="field">
                <label for="setup-business">Business name</label>
                <input id="setup-business" type="text" autocomplete="organization" maxlength="100">
              </div>
              <div class="field">
                <label for="setup-trade">Your trade</label>
                <select id="setup-trade"><option value="">Choose your trade</option>${TRADES.map(t => `<option>${esc(t)}</option>`).join('')}</select>
              </div>
              <p id="setup-error" role="alert" class="text-serious hide-empty"></p>
              <div><button type="submit" class="btn btn-main">Open my dashboard</button></div>
            </form>
          </section>

          <div id="trade" hidden data-static class="stack gap-6">
            <section id="install-app" hidden aria-labelledby="install-title" class="card row-between">
              <div class="row min-w-0" style="align-items:flex-start">
                <img src="/hobwell/icons/icon-192.png" alt="" width="40" height="40" class="qr">
                <div class="min-w-0 grow">
                  <h2 id="install-title" class="h4">Put Hobwell on your phone</h2>
                  <p id="install-text" class="small">Open your jobs and quotes in one tap from your home screen, full screen like an app.</p>
                </div>
              </div>
              <div class="row">
                <button type="button" id="install-button" hidden class="btn btn-main btn-sm"><i data-lucide="download"></i>Add to home screen</button>
                <button type="button" id="install-dismiss" class="btn btn-secondary btn-sm">Not now</button>
              </div>
            </section>
            <section id="notify-app" hidden aria-labelledby="notify-title" class="card row-between">
              <div class="min-w-0 grow">
                <h2 id="notify-title" class="h4">New jobs on this phone</h2>
                <p id="notify-text" class="small">Get a notification the moment a job near you is sent your way, as well as the email.</p>
                <p id="notify-status" role="status" class="small hide-empty"></p>
              </div>
              <button type="button" id="notify-button" hidden class="btn btn-main btn-sm">Turn on</button>
            </section>
            <section id="whatsapp-app" hidden aria-labelledby="whatsapp-title" class="card row-between">
              <div class="min-w-0 grow">
                <h2 id="whatsapp-title" class="h4">New jobs on WhatsApp</h2>
                <p id="whatsapp-text" class="small">A WhatsApp message when a job near you is sent your way, and the day before a booked job. Reply STOP at any time.</p>
                <p id="whatsapp-status" role="status" class="small hide-empty"></p>
              </div>
              <button type="button" id="whatsapp-button" hidden class="btn btn-main btn-sm">Turn on</button>
            </section>
            <p class="notice is-ask"><strong>Partly a preview.</strong> Jobs for you, your credentials and match fees are real. The missed calls, quiet quotes and cancelled slots further down are examples, so nothing is sent from them.</p>

            <div class="row-between">
              <div class="min-w-0">
                <p id="trade-business" class="small"></p>
                <h1 id="trade-title" class="h1 h1--result"></h1>
              </div>
              <div class="rel">
                <button id="pause-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="pause-menu" class="btn btn-secondary btn-sm"><i data-lucide="pause"></i>Pause catching</button>
                <div id="pause-menu" hidden class="menu-pop">
                  <p class="small" style="padding:4px 12px">Away for a bit?</p>
                  <button type="button" data-pause="today">For the rest of today</button>
                  <button type="button" data-pause="monday">Until Monday morning</button>
                  <button type="button" data-pause="week">For a week</button>
                  <button type="button" data-pause="fortnight">For two weeks</button>
                </div>
              </div>
            </div>

            <div id="paused-banner" hidden role="status" class="notice is-info row-between">
              <p class="min-w-0 grow"><span id="paused-text" class="block"></span><span class="small">Hobwell won’t text back, nudge or offer any slots until then.</span></p>
              <button id="resume-button" type="button" class="btn btn-main btn-sm"><i data-lucide="play"></i>Resume now</button>
            </div>

            <section aria-labelledby="hero-label" class="summary-panel stack gap-2">
              <p id="hero-label" class="muted">Jobs waiting for your quote</p>
              <p id="hero-figure" class="stat">0</p>
              <p id="hero-note" class="muted"><span id="booked-figure" class="tabular" style="color:var(--text-on-dark)">£0</span> won on Hobwell this month. <a href="#jobs-list" class="link nowrap">See your jobs</a></p>
              <div class="inset row-between" style="align-items:center">
                <span class="min-w-0"><span class="block">Auto-catch missed calls</span><span id="calls-switch-note" class="block small muted"></span></span>
                <button id="switch-calls" type="button" role="switch" aria-checked="true" aria-label="Auto-catch missed calls" data-setting="autoCalls" class="hb-switch hb-switch-light"><span></span></button>
              </div>
            </section>

            <section id="jobs" aria-labelledby="jobs-title" class="stack gap-2">
              <div class="row-between" style="align-items:flex-end">
                <h2 id="jobs-title" class="h2">Jobs for you</h2>
                <p id="jobs-count" class="small"></p>
              </div>
              <p id="jobs-status" role="status" aria-live="polite" class="notice is-clear hide-empty"></p>
              <p id="jobs-empty" hidden class="empty-box"></p>
              <ul id="jobs-list" class="stack gap-3"></ul>
            </section>

            <section id="ready" aria-labelledby="ready-title" class="card stack gap-3">
              <h2 id="ready-title" class="h2">Get ready for jobs</h2>
              <p id="ready-summary"></p>
              <form id="profile-form" class="stack gap-3 divider" novalidate>
                <h3 class="h3">Your business</h3>
                <div class="grid-2">
                  <div class="field">
                    <label for="profile-phone">Business phone</label>
                    <p class="hint">Shared only with customers who choose you.</p>
                    <input id="profile-phone" type="tel" autocomplete="tel" maxlength="20">
                  </div>
                  <div class="field">
                    <label for="profile-company">Company number (if you’re a limited company)</label>
                    <p class="hint">Customers see your company check beside your quote.</p>
                    <input id="profile-company" type="text" inputmode="text" maxlength="10" autocapitalize="characters">
                    <p id="profile-company-claim" hidden class="hint">Filled in from the company you claimed. Save your profile to add it.</p>
                  </div>
                </div>
                <div class="field">
                  <label for="profile-areas">Postcode districts you cover</label>
                  <p class="hint">The first half of a postcode, separated by commas. For example HP11, HP12, HP13, SL7.</p>
                  <input id="profile-areas" type="text" autocomplete="off" autocapitalize="characters">
                </div>
                <div id="radius-helper" class="notice is-info stack gap-2">
                  <p>Not sure of the codes? Fill them in from your base.</p>
                  <div class="row" style="align-items:flex-end">
                    <div class="field grow">
                      <label for="radius-postcode">Base postcode</label>
                      <input id="radius-postcode" type="text" maxlength="9" autocomplete="postal-code" autocapitalize="characters">
                    </div>
                    <div class="field" style="width:9rem">
                      <label for="radius-miles">Travel up to</label>
                      <select id="radius-miles"><option value="5">5 miles</option><option value="10" selected>10 miles</option><option value="15">15 miles</option></select>
                    </div>
                    <button type="button" id="radius-find" class="btn btn-secondary">Find districts</button>
                  </div>
                  <p id="radius-status" role="status" aria-live="polite" class="small hide-empty"></p>
                  <fieldset id="radius-results" hidden class="stack gap-2">
                    <legend class="field-label">Untick any you don’t want</legend>
                    <div id="radius-list" class="row"></div>
                    <div><button type="button" id="radius-use" class="btn btn-main btn-sm">Add to my areas</button></div>
                  </fieldset>
                </div>
                <fieldset class="stack gap-1">
                  <legend class="field-label">Jobs you take</legend>
                  <div id="profile-services" class="grid-2"></div>
                </fieldset>
                <p id="profile-error" role="alert" class="text-serious hide-empty"></p>
                <div><button type="submit" class="btn btn-main">Save business details</button></div>
              </form>
              <div class="stack gap-2 divider">
                <h3 class="h3">Your credentials</h3>
                <p>The Hobwell team checks each one against the official register. Jobs that legally need a registration only go to people we’ve verified for it, and anything that expires pauses matching until it’s updated.</p>
                <ul id="credential-list" class="stack gap-2"></ul>
                <details id="more-credentials" class="details">
                  <summary>Add another credential</summary>
                  <ul id="credential-extra" class="stack gap-2"></ul>
                </details>
              </div>
            </section>

            <section id="billing" hidden aria-labelledby="billing-title" class="card stack gap-3">
              <div class="row-between">
                <div class="min-w-0 grow stack gap-1">
                  <h2 id="billing-title" class="h2">Match fees</h2>
                  <p id="billing-summary"></p>
                  <p id="billing-founding" hidden class="notice is-clear"><span></span></p>
                </div>
                <button id="card-button" type="button" class="btn btn-main"><i data-lucide="credit-card"></i><span id="card-button-label">Add a card</span></button>
              </div>
              <p id="billing-status" role="status" aria-live="polite" class="notice is-clear hide-empty"></p>
              <div id="test-match" hidden class="stack gap-2 divider">
                <p><strong>Test mode.</strong> Try a match to see its fee charged to your saved card. Nothing real is charged. Use Stripe’s test card 4242 4242 4242 4242 with any future date and any CVC.</p>
                <div id="test-bands" class="grid-2"></div>
              </div>
              <ul id="fee-list" aria-label="Recent match fees" class="stack gap-1 divider hide-empty"></ul>
            </section>

            <section id="free-slot" aria-labelledby="free-slot-title" class="card stack gap-2">
              <h2 id="free-slot-title" class="h2">Got a free day?</h2>
              <p>A cancellation or a quiet day? Tell homeowners who already have an open job for your trade in your areas. They can ask you to quote, and you quote as normal. Add a discount off your quote if you like.</p>
              <form id="slot-form" class="grid-2" novalidate style="align-items:end">
                <div class="field"><label for="slot-date">Day</label><select id="slot-date"></select></div>
                <div class="field"><label for="slot-part">When</label><select id="slot-part"><option value="day">All day</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option></select></div>
                <div class="field"><label for="slot-discount">Offer</label><select id="slot-discount"><option value="0">No discount</option><option value="5">5% off my quote</option><option value="10">10% off my quote</option><option value="15">15% off my quote</option><option value="20">20% off my quote</option><option value="25">25% off my quote</option></select></div>
                <div><button type="submit" class="btn btn-main"><i data-lucide="send"></i>Tell homeowners</button></div>
              </form>
              <p id="slot-status" role="status" class="small hide-empty"></p>
              <ul id="slot-list" class="stack gap-1"></ul>
              <p class="small">A discount comes off the price you quote for that job, so only offer one you’ll honour. Homeowners hear about at most one free slot a day, and only for a job they’ve asked for help with.</p>
            </section>

            <section aria-labelledby="calls-title" class="stack gap-2">
              <div class="row-between" style="align-items:flex-end">
                <h2 id="calls-title" class="h2"><span data-total="calls"></span></h2>
                <p class="small">Caught while you were up a ladder</p>
              </div>
              <ul id="calls-list" class="stack gap-3"></ul>
            </section>

            <section aria-labelledby="quotes-title" class="stack gap-2">
              <div class="row-between" style="align-items:flex-end">
                <h2 id="quotes-title" class="h2"><span data-total="quotes"></span></h2>
                <p class="small">No reply for 48 hours or more</p>
              </div>
              <div class="card card-tight row-between" style="align-items:center">
                <span class="min-w-0"><span class="block">Nudge automatically</span><span class="block small">A friendly follow-up after 48 hours, sent for you</span></span>
                <button id="switch-quotes" type="button" role="switch" aria-checked="false" aria-label="Nudge quiet quotes automatically" data-setting="autoQuotes" class="hb-switch"><span></span></button>
              </div>
              <ul id="quotes-list" class="stack gap-3"></ul>
            </section>

            <section aria-labelledby="gaps-title" class="stack gap-2">
              <div class="row-between" style="align-items:flex-end">
                <h2 id="gaps-title" class="h2"><span data-total="gaps"></span></h2>
                <p class="small">Last-minute cancellations</p>
              </div>
              <div class="card card-tight row-between" style="align-items:center">
                <span class="min-w-0"><span class="block">Fill gaps automatically</span><span class="block small">Offer a cancelled slot to your waitlist straight away</span></span>
                <button id="switch-gaps" type="button" role="switch" aria-checked="false" aria-label="Fill cancelled slots automatically" data-setting="autoGaps" class="hb-switch"><span></span></button>
              </div>
              <ul id="gaps-list" class="stack gap-3"></ul>
            </section>

            <p id="setting-status" role="status" aria-live="polite" class="sr-only"></p>

            <section id="checkins" aria-labelledby="trade-checkins-title" class="stack gap-2">
              <h2 id="trade-checkins-title" class="h2">Your check-ins</h2>
              <p>Renewals and regular jobs for your business. We add one automatically 30 days before a checked credential expires.</p>
              <div data-checkins="trade"></div>
            </section>

            <section id="quote-links" aria-labelledby="quote-links-title" class="stack gap-2">
              <h2 id="quote-links-title" class="h2">Quote links</h2>
              <p>For customers you found yourself. Send them a link to your quote: they see your checks, accept it with their email, and confirm afterwards that it went as quoted. Confirmed jobs count on your public record. No fee, ever. Hobwell never contacts your customer about other quotes.</p>
              <form id="quote-link-form" novalidate class="card grid-2">
                <div class="field span-all">
                  <label for="ql-title">The job</label>
                  <p class="hint">For example, Replace kitchen mixer tap. Or paste a quote you’ve already written, like “New consumer unit and testing: £650”, and we’ll split out the price.</p>
                  <input id="ql-title" type="text" required maxlength="120">
                </div>
                <div class="field span-all">
                  <label for="ql-details">What’s included (optional)</label>
                  <p class="hint">Parts, labour, what’s not included, how long it takes.</p>
                  <textarea id="ql-details" rows="4" maxlength="2000"></textarea>
                  <div id="ql-checklist" aria-live="polite" class="notice is-info small hide-empty"></div>
                </div>
                <div class="field">
                  <label for="ql-price">Price (£)</label>
                  <input id="ql-price" type="number" inputmode="decimal" required min="1" max="100000" step="0.01" class="tabular">
                  <label class="small"><input id="ql-vat" type="checkbox" checked>Includes VAT, if you charge it</label>
                </div>
                <div class="field">
                  <label for="ql-valid">Valid for</label>
                  <select id="ql-valid"><option value="7">7 days</option><option value="14">14 days</option><option value="30" selected>30 days</option><option value="60">60 days</option></select>
                </div>
                <div class="row span-all">
                  <button type="submit" class="btn btn-main"><i data-lucide="link"></i>Create quote link</button>
                  <p id="ql-status" role="status" class="small"></p>
                </div>
                <div id="ql-share" hidden class="row span-all">
                  <a id="ql-share-wa" href="#" target="_blank" rel="noopener" class="btn btn-secondary btn-sm"><i data-lucide="message-circle"></i>Send on WhatsApp</a>
                  <a id="ql-share-email" href="#" class="btn btn-secondary btn-sm"><i data-lucide="mail"></i>Email</a>
                </div>
              </form>
              <p class="small">On your laptop, the <a href="/quote-links-extension" class="link">Hobwell Chrome extension</a> makes a quote link from any page.</p>
              <ul id="quote-links-list" class="stack gap-2"></ul>
            </section>

            <section id="signoffs" aria-labelledby="signoffs-title" class="stack gap-2">
              <h2 id="signoffs-title" class="h2">Scope locks and work records</h2>
              <p>For any job, however you found the customer. Before work, send a scope lock: they fix the work, price, dates and your warranty from their own inbox. When you’re done, they sign it off, and jobs done as agreed count on your public record. Hobwell only emails your customer once they’ve asked to. Free, always.</p>
              <form id="signoff-form" novalidate class="card grid-2">
                <fieldset class="span-all stack gap-1">
                  <legend class="field-label">When is the work?</legend>
                  <div class="row">
                    <label class="choice"><input type="radio" name="so-stage" value="before" checked>Not started: lock the scope</label>
                    <label class="choice"><input type="radio" name="so-stage" value="after">Already finished: get it signed off</label>
                  </div>
                </fieldset>
                <div class="field span-all">
                  <label for="so-title">The job</label>
                  <p class="hint">For example, Combi boiler replaced.</p>
                  <input id="so-title" type="text" required maxlength="120">
                </div>
                <div class="field span-all">
                  <label for="so-notes">Scope: what’s included (optional)</label>
                  <p id="so-notes-help" class="hint">Shown on the customer’s record. The job title may be published if they agree, so leave out names and addresses.</p>
                  <textarea id="so-notes" rows="3" maxlength="1000" aria-describedby="so-notes-help"></textarea>
                </div>
                <div class="field">
                  <label for="so-price">Fixed price (£)</label>
                  <input id="so-price" type="number" inputmode="decimal" min="1" max="1000000" step="0.01" class="tabular">
                </div>
                <div class="field">
                  <label for="so-materials">Of which materials (£, optional)</label>
                  <p id="so-materials-help" class="hint">Showing labour and materials separately builds trust; you can add receipts once the record is saved.</p>
                  <input id="so-materials" type="number" inputmode="decimal" min="0" max="1000000" step="0.01" class="tabular" aria-describedby="so-materials-help">
                  <label class="small"><input id="so-at-cost" type="checkbox">Materials charged at what I paid, and I’ll share the receipts</label>
                </div>
                <div class="field">
                  <label for="so-area">Postcode district (optional)</label>
                  <input id="so-area" type="text" maxlength="5" autocomplete="off" autocapitalize="characters">
                </div>
                <div class="field" data-stage="before">
                  <label for="so-start">Start date (optional)</label>
                  <input id="so-start" type="date">
                </div>
                <div class="field" data-stage="before">
                  <label for="so-target">Finished by (optional)</label>
                  <input id="so-target" type="date">
                </div>
                <div class="field" data-stage="after" hidden>
                  <label for="so-date">Finished on</label>
                  <input id="so-date" type="date">
                </div>
                <div class="field">
                  <label for="so-warranty">Your put-right warranty on the work</label>
                  <select id="so-warranty"><option value="0">None beyond the law</option><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12" selected>1 year</option><option value="24">2 years</option><option value="60">5 years</option><option value="120">10 years</option></select>
                </div>
                <div class="row span-all">
                  <button type="submit" class="btn btn-main"><i data-lucide="lock"></i><span id="so-submit-label">Create scope lock link</span></button>
                  <p id="so-status" role="status" class="small"></p>
                </div>
              </form>
              <ul id="signoff-list" class="stack gap-2"></ul>
            </section>

            <section id="customers" aria-labelledby="customers-title" class="stack gap-2">
              <div class="row-between">
                <div class="min-w-0 grow stack gap-1">
                  <h2 id="customers-title" class="h2">Your customers</h2>
                  <p>Once a job goes ahead, that customer is yours. Rebook them directly, any time, with no Hobwell fee.</p>
                </div>
                <button id="customers-csv" type="button" hidden class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Download as CSV</button>
              </div>
              <ul id="customers-list" class="stack gap-2"></ul>
              <p id="customers-empty" class="empty-box">Customers appear here after a job you were chosen for goes ahead.</p>
            </section>

            <section id="pass-on" hidden aria-labelledby="pass-on-title" class="card stack gap-2">
              <h2 id="pass-on-title" class="h2">Pass a job on</h2>
              <p>Fully booked, or asked for work you don’t do? Instead of “sorry, can’t help”, send the customer your link. They describe the job and Hobwell finds checked local professionals, with a note that you passed it on. You never see their details, only how many jobs you’ve passed on.</p>
              <p id="pass-on-inactive" hidden class="notice is-ask">Your link starts working once we’ve checked your ID. Add it under Get ready for jobs.</p>
              <div class="grid-2" style="align-items:end">
                <div class="field"><label for="pass-on-service">The job is for</label><select id="pass-on-service"><option value="">Any trade</option></select></div>
                <div class="field">
                  <label for="pass-on-link">Your link</label>
                  <input id="pass-on-link" type="text" readonly>
                </div>
              </div>
              <div class="row">
                ${copyButton('pass-on-link')}
                <a id="pass-on-whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer" class="btn btn-main btn-sm"><i data-lucide="message-circle"></i>Send on WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>
              </div>
              <p id="pass-on-count" class="small hide-empty"></p>
              <p class="small">When a job you passed on goes ahead with another checked business, you get half its match fee as credit off your own next match fees. Up to four credits a month; not for jobs you win yourself. <span id="pass-on-credit"></span></p>
            </section>

            <section id="bank-details" hidden aria-labelledby="bank-details-title" class="card stack gap-2">
              <h2 id="bank-details-title" class="h2">Bank details customers can check</h2>
              <p>Customers worry about fake invoices. Add the account you’re paid into, and anyone about to pay you can check an invoice’s details match it, on your Hobwell record.</p>
              <p class="small">We never show your details to anyone and never store your full account number: only a scrambled fingerprint to compare against, your sort code and the last 4 digits. To check them, email a bank letter or a recent statement header (showing the name, sort code and account number) to <a href="mailto:hello@hobwell.co.uk" class="link">hello@hobwell.co.uk</a>.</p>
              <p id="bank-current" class="hide-empty"></p>
              <form id="bank-edit" class="grid-2" novalidate style="align-items:end">
                <div class="field span-all"><label for="bank-name">Name on the account</label><input id="bank-name" autocomplete="off" maxlength="140"></div>
                <div class="field"><label for="bank-edit-sort">Sort code</label><p class="hint">Like 12-34-56.</p><input id="bank-edit-sort" inputmode="numeric" autocomplete="off" maxlength="8" class="tabular"></div>
                <div class="field"><label for="bank-edit-account">Account number</label><p class="hint">8 digits.</p><input id="bank-edit-account" inputmode="numeric" autocomplete="off" maxlength="8" class="tabular"></div>
                <div><button type="submit" class="btn btn-main">Save</button></div>
              </form>
              <div class="row"><button type="button" id="bank-remove" hidden class="plain link small">Remove bank details</button><p id="bank-status" role="status" aria-live="polite" class="small hide-empty"></p></div>
              <script>
                (() => {
                  const $ = id => document.getElementById(id);
                  const STATUS = { pending: 'Waiting for our check: email your bank letter or statement header to hello@hobwell.co.uk.', verified: 'Checked. Customers can now check invoices against it on your record.', rejected: 'We couldn’t check these details' };
                  const show = bank => {
                    $('bank-details').hidden = false;
                    $('bank-remove').hidden = !bank;
                    $('bank-current').textContent = bank ? \`\${bank.accountName} · \${bank.sortCode} · ending \${bank.last4}. \${STATUS[bank.status] || ''}\${bank.status === 'rejected' && bank.note ? \`: \${bank.note}\` : ''}\` : '';
                  };
                  const send = async body => {
                    const res = await fetch('/api/trade/bank', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) { show(data.bank); return true; }
                    $('bank-status').textContent = data.error === 'bad-details' ? 'Enter a 6-digit sort code and an 8-digit account number.' : data.error === 'bad-name' ? 'Enter the name on the account.' : 'That didn’t save. Please try again.';
                    return false;
                  };
                  $('bank-edit').addEventListener('submit', async event => {
                    event.preventDefault();
                    $('bank-status').textContent = '';
                    if (await send({ accountName: $('bank-name').value, sortCode: $('bank-edit-sort').value, account: $('bank-edit-account').value })) {
                      $('bank-edit-account').value = '';
                      $('bank-status').textContent = 'Saved. We’ll check them once your bank letter or statement arrives.';
                    }
                  });
                  $('bank-remove').addEventListener('click', async () => { if (await send({ action: 'remove' })) $('bank-status').textContent = 'Removed.'; });
                  fetch('/api/trade/bank', { credentials: 'same-origin', cache: 'no-store' }).then(res => (res.ok ? res.json() : null)).then(data => { if (data) show(data.bank); }).catch(() => {});
                })();
              </script>
            </section>

            <section id="insurance-offer" hidden aria-labelledby="insurance-offer-title" class="card stack gap-2">
              <h2 id="insurance-offer-title" class="h2">Insurance that knows you’re checked</h2>
              <p>We’re talking to an FCA-authorised insurance broker about public liability quotes for businesses Hobwell has checked: your ID, insurance, company record and signed-off jobs show the kind of risk insurers like.</p>
              <p class="small">Nothing is agreed yet, and Hobwell doesn’t sell or advise on insurance. If a partner is agreed, we’ll tell you who it is <span id="insurance-renews"></span>, and you decide. Nothing about you is passed on unless you ask.</p>
              <div class="row">
                <button type="button" id="insurance-yes" class="btn btn-main btn-sm">Yes, send me a quote at renewal</button>
                <button type="button" id="insurance-no" hidden class="btn btn-secondary btn-sm">I’ve changed my mind</button>
                <p id="insurance-status" role="status" aria-live="polite" class="small hide-empty"></p>
              </div>
              <script>
                (() => {
                  const $ = id => document.getElementById(id);
                  const when = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
                  const show = state => {
                    $('insurance-offer').hidden = false;
                    $('insurance-renews').textContent = state.renews ? 'before your insurance renews on ' + when(state.renews) : 'before your insurance next renews';
                    $('insurance-yes').hidden = state.wanted;
                    $('insurance-no').hidden = !state.wanted;
                    $('insurance-status').textContent = state.wanted ? 'You’re on the list for a quote.' : '';
                  };
                  const send = async wanted => {
                    $('insurance-yes').disabled = $('insurance-no').disabled = true;
                    try {
                      const res = await fetch('/api/trade/insurance-quote', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wanted }) });
                      if (res.ok) show(await res.json());
                      else $('insurance-status').textContent = 'That didn’t save. Please try again.';
                    } finally {
                      $('insurance-yes').disabled = $('insurance-no').disabled = false;
                    }
                  };
                  $('insurance-yes').addEventListener('click', () => send(true));
                  $('insurance-no').addEventListener('click', () => send(false));
                  fetch('/api/trade/insurance-quote', { credentials: 'same-origin', cache: 'no-store' })
                    .then(res => (res.ok ? res.json() : null))
                    .then(state => { if (state) show(state); })
                    .catch(() => {});
                })();
              </script>
            </section>

            <section id="record" aria-labelledby="record-title" class="card stack gap-3">
              <h2 id="record-title" class="h2">Your Hobwell record</h2>
              <p>A public page showing your checks and track record, with a badge for your website and a QR code for your van, invoices or cards. It never shows your phone, email or address.</p>
              <p class="notice is-clear">Your record shows customers you meet <a href="/rules#standard" class="link">the Hobwell standard</a>: the same rules every business here keeps. If a check expires or your company record changes, jobs that need it pause until it’s put right.</p>
              <p id="record-off" class="empty-box">Checking your record…</p>
              <div id="record-on" hidden class="stack gap-4">
                <div class="field">
                  <label for="record-link">Your record link</label>
                  <input id="record-link" type="text" readonly>
                  <div class="row">${copyButton('record-link')}<a id="record-open" href="/" target="_blank" rel="noopener" class="btn btn-secondary btn-sm"><i data-lucide="external-link"></i>Open</a></div>
                </div>
                <div class="notice is-info stack gap-1">
                  <label for="deposit-line"><strong>Asking for a deposit?</strong> Send this with your bank details</label>
                  <input id="deposit-line" type="text" readonly>
                  <div class="row">${copyButton('deposit-line')}<a id="deposit-whatsapp" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-main btn-sm"><i data-lucide="message-circle"></i>Send on WhatsApp</a></div>
                  <p class="small">Your customer sees your company, ID and insurance checks, and can confirm your bank details are really yours, so deposits get paid without the worry. Add your bank details under “Bank details” above and we’ll check them. <a id="deposit-preview" href="#" target="_blank" rel="noopener" class="link">See what they see</a></p>
                </div>
                <div class="field">
                  <label for="trust-line">A line for the bottom of your quotes, emails and WhatsApp messages</label>
                  <input id="trust-line" type="text" readonly>
                  <div class="row">${copyButton('trust-line', 'Copy line')}</div>
                  <p class="hint">Customers who tap it see your checks live, so it helps you win against cheaper quotes from people nobody has checked.</p>
                </div>
                <div class="field">
                  <label for="reply-message">Replying to someone who needs a trade? (Facebook, Nextdoor, Gumtree)</label>
                  <textarea id="reply-message" rows="4"></textarea>
                  <div class="row">${copyButton('reply-message', 'Copy reply')}</div>
                  <p class="hint">Edit it to answer their post. Reply only to real requests, as yourself, and follow each group’s rules: the same message pasted everywhere gets accounts blocked.</p>
                </div>
                <div class="grid-2">
                  <div class="stack gap-2 min-w-0">
                    <p class="field-label">Badge for your website</p>
                    <img id="record-badge" alt="" width="360" height="104" style="max-width:100%;height:auto">
                    <p class="hint">It updates itself: your Companies House status and years trading, your checks, and jobs that went ahead or were confirmed done as quoted. When a customer or letting agent clicks it, they get a live check, signed by Hobwell, that they can keep before paying you.</p>
                    <div class="field">
                      <label for="record-embed">Paste this code into your website to show the badge</label>
                      <textarea id="record-embed" readonly rows="3" class="mono"></textarea>
                      <div>${copyButton('record-embed', 'Copy badge code', 'code')}</div>
                    </div>
                  </div>
                  <div class="stack gap-2">
                    <p class="field-label">QR code for your van and signs</p>
                    <img id="record-qr" alt="QR code that opens your Hobwell record" width="148" height="148" class="qr">
                    <div><a id="record-qr-download" href="/" download="hobwell-record-qr.svg" class="btn btn-main btn-sm"><i data-lucide="download"></i>Download QR code</a></div>
                    <p class="hint">A sharp SVG file that stays crisp at any size, ready for a printer or sign-writer.</p>
                    <div><a id="record-stickers" href="/" target="_blank" rel="noopener" class="btn btn-secondary btn-sm"><i data-lucide="sticker"></i>Print van and quote stickers</a></div>
                    <p class="hint">“Checked by Hobwell, scan to verify”, for your dashboard, quotes and invoices. Customers who scan see your live checks.</p>
                  </div>
                </div>
                <div id="record-invoice" class="stack gap-2 divider">
                  <p class="field-label">For your quotes and invoices</p>
                  <p class="hint">Image files you can add as a logo in Xero, QuickBooks, Tradify or a Word template, so every customer sees you’re checked.</p>
                  <div class="row">
                    <a id="record-badge-png" href="/" download="hobwell-badge.png" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Badge (PNG)</a>
                    <a id="record-qr-png" href="/" download="hobwell-record-qr.png" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>QR code (PNG)</a>
                  </div>
                  <div class="field">
                    <label for="record-quote-line">A line for the bottom of every quote and invoice</label>
                    <textarea id="record-quote-line" readonly rows="2"></textarea>
                    <div>${copyButton('record-quote-line', 'Copy line')}</div>
                    <p class="hint">Customers who click it see a live, signed check of your ID, insurance and company status, so a quote from you is easy to trust, even for customers who found you themselves.</p>
                  </div>
                </div>
                <div id="record-email" class="field">
                  <label for="record-email-embed">For your email signature (an image version email apps can show)</label>
                  <textarea id="record-email-embed" readonly rows="3" class="mono"></textarea>
                  <div>${copyButton('record-email-embed', 'Copy signature code', 'mail')}</div>
                </div>
              </div>
            </section>

            <section id="your-data" aria-labelledby="data-title" class="card stack gap-2">
              <h2 id="data-title" class="h2">Your data</h2>
              ${switchRow('List me in the open directory', 'Shares your business name, trade, areas, checked credentials and track record in Hobwell’s <a href="/open#data" class="link">open data feed</a>, so local guilds and other honest directories can list you too. Never your phone, email or address. Off by default.', 'aria-checked="false" aria-label="List me in the open directory" data-setting="openDirectory"', ' id="open-directory-label"')}
              ${switchRow('Let homeowners check your number', 'When someone you’ve called or texted types your business phone into Hobwell’s check, they’ll see it’s you and what Hobwell has checked. Your number is never shown to anyone who doesn’t already have it. Works while you’re in the open directory.', 'aria-checked="false" aria-label="Let homeowners check your number" data-setting="phoneLookup"')}
              <div class="row-between divider">
                <span class="min-w-0"><span class="block">Export everything</span><span class="block small">Your business details, credentials, jobs, customers and fees, as one file.</span></span>
                <a href="/api/account/export" download class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Export my data</a>
              </div>
              <details class="details">
                <summary>Delete your account</summary>
                <div class="stack gap-2">
                  <p class="small">Removes your business, credentials and saved card for good. Any open quotes are withdrawn, so no customer is left waiting.</p>
                  <form id="trade-delete-form" class="stack gap-2" novalidate>
                    <div class="field">
                      <label for="trade-delete-password">Enter your password to confirm</label>
                      <input id="trade-delete-password" type="password" autocomplete="current-password" maxlength="128" required>
                    </div>
                    <p id="trade-delete-error" role="alert" class="text-serious hide-empty"></p>
                    <div><button type="submit" class="btn btn-danger"><i data-lucide="trash-2"></i>Delete my account</button></div>
                  </form>
                </div>
              </details>
            </section>

            <nav aria-label="Account" class="row divider">
              <a href="/account" class="link">Saved companies and account settings</a>
              <a href="/check" class="link">Check a business</a>
              <a href="/contact" class="link">Talk to us</a>
            </nav>
          </div>
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Your trade dashboard | Hobwell',
    description: 'Your Hobwell trade dashboard: jobs, credentials, match fees and your public record.',
    path: '/trade',
    noindex: true,
    body,
    scripts: `<script src="/hobwell/vendor/lucide.min.js?v=a4ea31a7" defer></script>
  <script src="/hobwell/quote-rules.js?v=f27d259c" defer></script>
  <script src="/hobwell/clear-quote.js?v=2bd8790a" defer></script>
  <script src="/hobwell/trade-new.js?v=3" defer></script>
  <script src="/hobwell/checkins-new.js?v=2" defer></script>`,
  })
}
