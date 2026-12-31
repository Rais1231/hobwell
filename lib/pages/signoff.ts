import 'server-only'
import { escapeHtml, loadTemplate, renderPage, safeJson } from '@/lib/page-template'
import { CUSTOMER_TAGS, type SignoffView } from '@/lib/signoffs'

// /lock/<id>: a scope lock and work record. Anyone with the link sees the agreed terms, the business and its
// checks, and the trail. The customer's own link (?t=) adds their next step: lock the scope, sign off the work, or
// report a problem during the warranty. Never shows the customer's email or anyone's private feedback.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'
const field = 'mt-1.5 w-full rounded-xl border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60'
const button = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#244B3D] px-5 py-3 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-60'
const light = 'inline-flex w-fit items-center gap-2 rounded-full bg-[#FFFFFF] px-5 py-3 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9] disabled:opacity-60'
const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
const gbp = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function checks(v: SignoffView) {
  const b = v.business
  const rows = b.credentials
    .map(c => `<li class="flex items-start gap-3 py-2.5">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(c.label)}${c.scheme ? ` <span class="text-sm text-[#465245]">· ${escapeHtml(c.scheme)}</span>` : ''}</span></li>`)
    .join('')
  return `
        <aside aria-labelledby="checks-title" class="self-start rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="checks-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('badge-check', 18, 'text-[#244B3D]')}Checked by Hobwell</h2>
          <ul class="mt-3 flex flex-col divide-y divide-[#DDE2D5]">${rows || '<li class="py-2.5 text-[15px] text-[#465245]">No current checks yet.</li>'}</ul>
          ${b.companyNumber && !b.companyBlocked ? `<p class="mt-4 flex items-start gap-2 text-[15px] text-[#465245]">${icon('building-2', 16, 'mt-1 text-[#929E73]')}<span>Limited company ${escapeHtml(b.companyNumber)} · <a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">Live Companies House check</a></span></p>` : ''}
          ${b.recordId ? `<p class="mt-3 text-[15px]"><a href="/r/${encodeURIComponent(b.recordId)}" class="${link}">See their public Hobwell record</a></p>` : ''}
        </aside>`
}

function terms(v: SignoffView) {
  const rows = [
    ['Price', v.pricePence ? `${gbp(v.pricePence)}, fixed` : 'Not set on this record'],
    v.pricePence && v.materialsPence !== null && v.materialsPence !== undefined
      ? ['Breakdown', `Labour and other ${gbp(v.pricePence - v.materialsPence)} · materials ${gbp(v.materialsPence)}${v.materialsAtCost ? ', charged at what the business paid' : ''}`]
      : null,
    v.startOn || v.targetOn ? ['Dates', [v.startOn ? `Starts ${day(v.startOn)}` : null, v.targetOn ? `finished by ${day(v.targetOn)}` : null].filter(Boolean).join(', ')] : null,
    ['Warranty', v.warrantyMonths ? `${v.warrantyMonths >= 12 && v.warrantyMonths % 12 === 0 ? `${v.warrantyMonths / 12} year${v.warrantyMonths === 12 ? '' : 's'}` : `${v.warrantyMonths} month${v.warrantyMonths === 1 ? '' : 's'}`} on the work${v.warrantyUntil ? `, until ${day(v.warrantyUntil)}` : ' from when it’s finished'}. The business will put right faults in its work during this time.` : 'None beyond your legal rights'],
    v.postcodeArea ? ['Area', v.postcodeArea] : null,
  ].filter((r): r is string[] => Boolean(r))
  return `<dl class="grid gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:grid-cols-[8rem_1fr] sm:p-6">${rows.map(([k, val]) => `<dt class="text-sm text-[#465245]">${k}</dt><dd class="text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(val)}</dd>`).join('')}</dl>`
}

function trail(v: SignoffView) {
  const steps: { done: boolean; text: string; icon: string }[] = [{ done: true, text: `Terms set out by ${v.business.name} on ${day(v.createdAt)}`, icon: 'file-text' }]
  if (v.lockedAt) steps.push({ done: true, text: `Locked by the customer on ${day(v.lockedAt)}`, icon: 'lock' })
  else if (!v.completedOn) steps.push({ done: false, text: 'Waiting for the customer to lock the scope', icon: 'lock' })
  steps.push(v.completedOn ? { done: true, text: `Finished on ${day(v.completedOn)}`, icon: 'hammer' } : { done: false, text: 'Work not finished yet', icon: 'hammer' })
  if (v.signedAt) {
    const verdict = v.promiseKept ? (v.priceKept === false ? 'work done as agreed, price changed' : 'promise kept') : 'not done as agreed'
    steps.push({ done: true, text: `Signed off by the customer on ${day(v.signedAt)}: ${verdict}`, icon: v.promiseKept ? 'pen-line' : 'triangle-alert' })
  } else if (v.completedOn) steps.push({ done: false, text: 'Waiting for the customer to sign off', icon: 'pen-line' })
  for (const e of v.events) steps.push(e.type === 'problem' ? { done: true, text: `Problem reported on ${day(e.at)}`, icon: 'triangle-alert' } : { done: true, text: `Put right on ${day(e.at)}`, icon: 'wrench' })
  if (v.problemAt && !v.putRightAt) steps.push({ done: false, text: 'Waiting to be put right', icon: 'wrench' })
  return `<ol class="flex flex-col gap-3">${steps.map(s => `<li class="flex items-center gap-3 text-[15px] ${s.done ? 'text-[#263E34]' : 'text-[#465245]'}"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${s.done ? 'bg-[#244B3D] text-[#FFFFFF]' : 'border border-[#DDE2D5] text-[#929E73]'}">${icon(s.icon, 15)}</span>${escapeHtml(s.text)}</li>`).join('')}</ol>`
}

const askForm = (heading: string, text: string, cta: string) =>
  `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">${heading}</h2><p class="text-[15px] leading-relaxed text-[#263E34]">${text}</p><form id="sign-ask" class="flex flex-col gap-3 sm:flex-row sm:items-end" novalidate><div class="flex-1"><label for="sign-email" class="text-sm text-[#465245]">Your email</label><input id="sign-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div><button type="submit" class="${button}">${cta}</button></form><p id="sign-ask-status" role="status" class="text-sm text-[#465245]"></p></section>`

const yesNo = (name: string, legend: string) =>
  `<fieldset class="flex flex-col gap-2"><legend class="text-[15px] text-[#FFFFFF]">${legend}</legend><div class="flex gap-2">${['yes', 'no'].map(v => `<label class="flex cursor-pointer items-center gap-2 rounded-full border border-[#EEF1DF]/40 px-4 py-2 text-sm has-[:checked]:bg-[#FFFFFF] has-[:checked]:text-[#244B3D]"><input type="radio" name="${name}" value="${v}" class="sr-only">${v === 'yes' ? 'Yes' : 'No'}</label>`).join('')}</div></fieldset>`

function signForm(v: SignoffView) {
  return `
          <section class="flex flex-col gap-5 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6">
            <div><h2 class="text-lg font-normal tracking-tight text-[#FFFFFF]">Sign off the work</h2><p class="mt-1 text-[15px] leading-relaxed">Two questions, answered honestly, make the record mean something. Only sign off once the work is finished.</p></div>
            <form id="sign-form" class="flex flex-col gap-5" novalidate>
              ${v.pricePence ? yesNo('priceKept', `Did the price stay at ${gbp(v.pricePence)}?`) : ''}
              ${yesNo('promiseKept', 'Was the work done as agreed?')}
              <div class="flex flex-col gap-2 rounded-xl bg-[#1B3B30] p-4">
                <p class="text-[15px] text-[#FFFFFF]">What could have gone better? <span class="text-sm text-[#EEF1DF]/80">(optional, private)</span></p>
                <div class="flex flex-wrap gap-2">${CUSTOMER_TAGS.map(t => `<label class="flex cursor-pointer items-center gap-2 rounded-full border border-[#EEF1DF]/30 px-3 py-1.5 text-sm has-[:checked]:bg-[#FFFFFF] has-[:checked]:text-[#244B3D]"><input type="checkbox" name="tags" value="${escapeHtml(t)}" class="sr-only">${escapeHtml(t)}</label>`).join('')}</div>
                <label for="sign-note" class="sr-only">Anything else (private)</label>
                <textarea id="sign-note" rows="2" maxlength="1000" placeholder="Anything else? Only the business sees this." class="w-full rounded-xl border border-[#EEF1DF]/30 bg-[#244B3D] px-3.5 py-2.5 text-sm text-[#FFFFFF] outline-none placeholder:text-[#EEF1DF]/60 focus:border-[#EEF1DF]"></textarea>
              </div>
              <label class="flex items-start gap-3 text-[15px] leading-relaxed"><input id="sign-publish" type="checkbox" class="mt-1 h-4 w-4 accent-[#FFFFFF]"><span>Publish an anonymised record on Hobwell: the job, ${v.postcodeArea ? `the area (${escapeHtml(v.postcodeArea)}), ` : ''}the month and your answers. Never your name, email or address.</span></label>
              <div class="flex flex-wrap items-center gap-3"><button type="submit" class="${light}">${icon('check', 16)}Sign off the work</button><p id="sign-status" role="status" class="text-sm"></p></div>
            </form>
            <p class="border-t border-[#EEF1DF]/20 pt-4 text-sm leading-relaxed text-[#EEF1DF]/90">The business can also keep a private note about how the job went with you. It’s never public or shared with other businesses, and you can ask us for a copy at any time. <a href="/privacy#sign-offs" class="underline underline-offset-4">How we handle this</a></p>
          </section>`
}

// What usually comes next after a signed-off job, limited to services Hobwell covers. Matched on the business's
// trade and the job title; the first rule that fits wins.
const NEXT_STEPS: { match: RegExp; next: { service: string; why: string }[] }[] = [
  { match: /bath|shower|kitchen|plumb|tap|toilet|leak/i, next: [{ service: 'Handyman', why: 'tiling, sealant, boxing in or decorating' }, { service: 'Electrical', why: 'an extractor fan or new lighting' }] },
  { match: /rewire|consumer unit|fuse|electric|socket|lighting/i, next: [{ service: 'Handyman', why: 'filling, plastering and decorating after the cables' }, { service: 'Heating', why: 'a boiler service while the house is opened up' }] },
  { match: /boiler|heating|radiator|gas/i, next: [{ service: 'Plumbing', why: 'radiators, valves or a power flush' }, { service: 'Electrical', why: 'a smart thermostat or wiring' }] },
  { match: /roof|gutter|chimney|driveway/i, next: [{ service: 'Roof & driveway cleaning', why: 'moss, gutters or the driveway' }, { service: 'Handyman', why: 'fascias, sheds or small repairs' }] },
  { match: /tree|hedge|stump/i, next: [{ service: 'Gardening & fencing', why: 'fencing, turf or a tidy-up' }] },
  { match: /garden|fenc|lawn|patio/i, next: [{ service: 'Tree removal', why: 'trees or stumps' }, { service: 'Roof & driveway cleaning', why: 'jet-washing the patio or drive' }] },
]

/** One calm "what's next" suggestion for the customer after they've signed off. On this page only, never emailed. */
function nextStep(v: SignoffView) {
  const text = `${v.business.trade ?? ''} ${v.title}`
  const rule = NEXT_STEPS.find(r => r.match.test(text))
  if (!rule) return ''
  const links = rule.next
    .map(n => `<li><a href="/brief?service=${encodeURIComponent(n.service)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">${escapeHtml(n.service)}</a> <span class="text-[#465245]">for ${escapeHtml(n.why)}</span></li>`)
    .join('')
  return `<section aria-labelledby="next-title" class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6"><h2 id="next-title" class="text-lg font-normal tracking-tight">Anything else to finish off?</h2><p class="text-[15px] leading-relaxed text-[#465245]">Get up to three quotes from checked local professionals, free and with no calls until you choose:</p><ul class="flex flex-col gap-1.5 text-[15px] leading-relaxed">${links}</ul></section>`
}

function actions(v: SignoffView, customer: boolean) {
  const today = new Date().toISOString().slice(0, 10)
  const name = escapeHtml(v.business.name)
  switch (v.stage) {
    case 'awaiting-lock':
      return customer
        ? `<section class="flex flex-col gap-3 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6"><h2 class="text-lg font-normal tracking-tight text-[#FFFFFF]">Lock this scope?</h2><p class="text-[15px] leading-relaxed">Locking fixes the work, price, dates and warranty above. Neither side can change them here afterwards, and you’ll sign it off when the work is done.</p><div class="flex flex-wrap items-center gap-3"><button type="button" id="lock-scope" class="${light}">${icon('lock', 16)}Lock this scope</button><p id="lock-status" role="status" class="text-sm"></p></div></section>`
        : askForm('Are you the customer?', `Lock what you’ve agreed with ${name} before work starts. Confirm from your own inbox; Hobwell won’t email you otherwise.`, 'Email me a link to lock it')
    case 'locked':
      return `<section class="flex items-start gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#263E34] sm:p-6">${icon('lock', 18, 'mt-0.5 text-[#244B3D]')}<p>Locked by the customer. ${customer ? 'We’ll email you when the business marks the work finished, so you can sign it off.' : 'The customer signs it off when the work is finished.'}</p></section>`
    case 'awaiting-signoff':
      if (customer) return signForm(v)
      return v.lockedAt
        ? `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">Finished, waiting for sign-off</h2><p class="text-[15px] leading-relaxed text-[#263E34]">The customer who locked this scope signs it off. Lost the email? Enter the same address to get a new link.</p><form id="sign-ask" class="flex flex-col gap-3 sm:flex-row sm:items-end" novalidate><div class="flex-1"><label for="sign-email" class="text-sm text-[#465245]">Your email</label><input id="sign-email" type="email" maxlength="254" autocomplete="email" class="${field}"></div><button type="submit" class="${button}">Email me a new link</button></form><p id="sign-ask-status" role="status" class="text-sm text-[#465245]"></p></section>`
        : askForm('Are you the customer?', `Sign off the work from your own inbox. You get a dated record of the work${v.warrantyMonths ? ' and its warranty' : ''}, and ${name} gets it counted on their record if it was done as agreed.`, 'Email me a link to sign off')
    default: {
      if (!customer) return ''
      const problem =
        v.warrantyUntil && v.warrantyUntil >= today && v.stage !== 'problem'
          ? `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6"><h2 class="text-lg font-normal tracking-tight">Something not right?</h2><p class="text-[15px] leading-relaxed text-[#263E34]">Under the warranty, until ${day(v.warrantyUntil)}, you can report a problem here. ${name} is emailed your message and email address so they can arrange to put it right.</p><form id="problem-form" class="flex flex-col gap-3" novalidate><label for="problem-note" class="text-sm text-[#465245]">What’s wrong</label><textarea id="problem-note" rows="3" maxlength="1000" class="${field} leading-relaxed"></textarea><button type="submit" class="${button}">${icon('triangle-alert', 16)}Report a problem</button></form><p id="problem-status" role="status" class="text-sm text-[#465245]"></p></section>`
          : ''
      // Withdrawing consent to publish is as easy as giving it: one button on the customer's own link.
      const publishing = `<section class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><p class="text-[15px] leading-relaxed text-[#263E34]">${v.isPublic ? 'Your anonymised record is published on Hobwell.' : 'Your record isn’t published. You can publish an anonymised version: the job, area, month and your answers, never your name or address.'}</p><div class="flex shrink-0 flex-wrap items-center gap-3"><button type="button" id="publish-toggle" data-publish="${v.isPublic ? 'false' : 'true'}" class="inline-flex w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#244B3D] px-4 py-2.5 text-sm text-[#244B3D] transition hover:bg-[#FFFFFF] disabled:opacity-60">${icon(v.isPublic ? 'eye-off' : 'eye', 16)}${v.isPublic ? 'Stop publishing my record' : 'Publish my record'}</button><p id="publish-status" role="status" class="text-sm text-[#465245]"></p></div></section>`
      return problem + publishing + nextStep(v)
    }
  }
}

type ReceiptLink = { id: number; name: string; type: string; url: string; kind?: string; certificate?: string | null; reference?: string | null }

const fileLink = (r: ReceiptLink, label: string) => `<li><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-[#244B3D] underline decoration-[#929E73] underline-offset-4">${icon(r.type === 'application/pdf' ? 'file-text' : 'image', 16)}${escapeHtml(label)}</a></li>`

function receiptsSection(files: ReceiptLink[], total: number) {
  if (!total && !files.length) return ''
  if (!files.length) {
    return `<p class="flex items-center gap-2 text-sm text-[#465245]">${icon('receipt', 16, 'text-[#244B3D]')}${total} materials receipt${total === 1 ? '' : 's'} shared with the customer.</p>`
  }
  const certificates = files.filter(f => f.kind === 'certificate')
  const receipts = files.filter(f => f.kind !== 'certificate')
  const certs = certificates.length
    ? `<section aria-labelledby="certs-title" class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6"><h2 id="certs-title" class="text-lg font-normal tracking-tight">Certificates</h2><p class="text-sm leading-relaxed text-[#465245]">Keep these: you’ll need them when you sell. They’re also in your <a href="/home-pack" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Home Work Pack</a> once you’ve signed off.</p><ul class="flex flex-col gap-1.5 text-[15px]">${certificates.map(r => fileLink(r, `${r.certificate ?? 'Certificate'}${r.reference ? ` (ref. ${r.reference})` : ''}`)).join('')}</ul></section>`
    : ''
  const recs = receipts.length
    ? `<section aria-labelledby="receipts-title" class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6"><h2 id="receipts-title" class="text-lg font-normal tracking-tight">Materials receipts</h2><ul class="flex flex-col gap-1.5 text-[15px]">${receipts.map(r => fileLink(r, r.name)).join('')}</ul></section>`
    : ''
  return certs + recs
}

export async function signoffPage(v: SignoffView, origin: string, token: string | null, extras: { receipts?: ReceiptLink[]; receiptTotal?: number } = {}) {
  const template = await loadTemplate('town')
  const customer = Boolean(token)
  const body = `
      <div class="grid gap-8 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <article aria-labelledby="sign-title" class="flex flex-col gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Scope lock and work record · ${escapeHtml(v.business.name)}</p>
            <h1 id="sign-title" class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(v.title)}</h1>
            ${v.notes ? `<p class="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(v.notes)}</p>` : ''}
          </div>
          ${terms(v)}
          ${receiptsSection(extras.receipts ?? [], extras.receiptTotal ?? 0)}
          ${actions(v, customer)}
          <section aria-labelledby="trail-title" class="flex flex-col gap-3 border-t border-[#DDE2D5] pt-6">
            <h2 id="trail-title" class="text-lg font-normal tracking-tight">The record</h2>
            ${trail(v)}
            <p class="text-sm text-[#465245]">Dates are recorded by Hobwell when each step happens and can’t be edited. The customer confirms from their own email address, which is never shown.</p>
            ${
              v.signedAt
                ? `<div class="flex flex-col gap-2 rounded-xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#263E34]">
              <p>This job has a signed receipt anyone can check, without the price or anything personal. Stick a copy inside the fuse box or boiler cupboard, so whoever lives here next knows who did it.</p>
              <div class="flex flex-wrap gap-3 text-sm"><a href="/receipt/${encodeURIComponent(v.id)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See the signed receipt</a><a href="/receipt/${encodeURIComponent(v.id)}/sticker" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Print a sticker</a></div>
            </div>`
                : ''
            }
          </section>
        </article>
        ${checks(v)}
      </div>
      <script id="sign-data" type="application/json">${safeJson({ id: v.id, token })}</script>
      <script>
        (() => {
          const data = JSON.parse(document.getElementById('sign-data').textContent);
          const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) })).catch(() => ({ ok: false, body: {} }));
          const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Please refresh the page and try again.', 'own-email': 'That’s the business’s own email. The customer uses theirs.', 'already-signed': 'This work has already been signed off.', 'locked-by-another': 'This scope was locked with a different email. Use that address.', 'claimed-by-another': 'A link for this record was already sent to a different email. Use that address, or ask the business to send you a new record.', 'bad-email': 'Enter a valid email address.', 'bad-note': 'Describe the problem in a sentence or more.', 'answers-needed': 'Answer both questions to sign off.', 'out-of-warranty': 'The warranty on this work has ended.', 'already-open': 'A problem is already open on this record.', 'not-finished': 'The business hasn’t marked the work finished yet.', 'already-locked': 'This scope is already locked.', expired: 'This link has expired. Ask for a new one on this page.', 'rate-limited': 'Too many requests just now. Please try again later.' };
          const message = res => ERRORS[res.body.error] || 'That didn’t work. Please try again.';
          document.getElementById('sign-ask')?.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('sign-ask-status');
            const email = document.getElementById('sign-email').value.trim();
            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = ERRORS['bad-email']; return; }
            status.textContent = 'Sending…';
            const res = await post('/api/sign/request', { id: data.id, email });
            status.textContent = res.ok ? 'Check your inbox for your link. It works for 14 days.' : message(res);
          });
          const toggle = document.getElementById('publish-toggle');
          toggle?.addEventListener('click', async () => {
            toggle.disabled = true;
            const status = document.getElementById('publish-status');
            status.textContent = 'Saving…';
            const res = await post('/api/sign/publish', { token: data.token, publish: toggle.dataset.publish === 'true' });
            if (res.ok) { location.reload(); return; }
            status.textContent = message(res);
            toggle.disabled = false;
          });
          const lock = document.getElementById('lock-scope');
          lock?.addEventListener('click', async () => {
            lock.disabled = true;
            const status = document.getElementById('lock-status');
            status.textContent = 'Locking…';
            const res = await post('/api/sign/lock', { token: data.token });
            if (res.ok) { location.reload(); return; }
            status.textContent = message(res);
            lock.disabled = false;
          });
          const form = document.getElementById('sign-form');
          form?.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('sign-status');
            const answer = name => { const el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value === 'yes' : null; };
            const priceAsked = Boolean(form.querySelector('input[name="priceKept"]'));
            const priceKept = priceAsked ? answer('priceKept') : true;
            const promiseKept = answer('promiseKept');
            if (priceKept === null || promiseKept === null) { status.textContent = ERRORS['answers-needed']; return; }
            const submit = form.querySelector('button[type=submit]');
            submit.disabled = true;
            status.textContent = 'Signing off…';
            const res = await post('/api/sign/confirm', { token: data.token, priceKept, promiseKept, publish: document.getElementById('sign-publish').checked, tags: [...form.querySelectorAll('input[name="tags"]:checked')].map(el => el.value), note: document.getElementById('sign-note').value.trim() });
            if (res.ok) { location.reload(); return; }
            status.textContent = message(res);
            submit.disabled = false;
          });
          document.getElementById('problem-form')?.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('problem-status');
            const note = document.getElementById('problem-note').value.trim();
            if (note.length < 10) { status.textContent = ERRORS['bad-note']; return; }
            status.textContent = 'Sending…';
            const res = await post('/api/sign/problem', { token: data.token, note });
            if (res.ok) { location.reload(); return; }
            status.textContent = message(res);
          });
        })();
      </script>`
  return renderPage(template, { title: `${v.title}: work record from ${v.business.name} — Hobwell`, description: `Scope lock and work record for ${v.title}, by ${v.business.name}.`, url: `${origin}/lock/${v.id}`, noindex: true }, body)
}
