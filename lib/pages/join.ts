import 'server-only'
import type { FoundingStatus } from '@/lib/founding'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { escapeHtml } from '@/lib/page-template'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'
import { STANDARD } from '@/lib/standard'
import type { Demand } from '@/lib/recruitment'

// /join: the pitch for tradespeople, to share by link, and /join/flyer: the same as a printable A4 sheet.
// Fees come from MATCH_FEE_BANDS, so both stay right if prices change.
//
// Letters test three hooks, by the first letter of their code (/join?ref=B017&co=12345678):
//   A: real jobs waiting nearby (only shown when there are some; otherwise the page opens as usual)
//   B: the company has a clean record on Hobwell (only when the register shows it trading with no warning signs)
//   C: the company already has a page on Hobwell; just say where to send enquiries
//   D: "N people checked your company on Hobwell in the last 30 days" (only when at least 3 did; otherwise C).
//      Also shown, without a letter, to a company arriving from its own page's "Get checked" link.
// Every visitor gets "Send me enquiries": one mobile or email, no account, and their company card to use today.

const SIGN_UP = '/sign-up?as=trade'

const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { maximumFractionDigits: 0 })}`
const FEES = [
  ['Job under £300', MATCH_FEE_BANDS.small.pence],
  ['Under £1,500', MATCH_FEE_BANDS.standard.pence],
  ['Under £5,000', MATCH_FEE_BANDS.large.pence],
  ['£5,000 and over', MATCH_FEE_BANDS.major.pence],
] as const

const STEPS = [
  ['Get checked', 'We check your ID and public liability insurance, plus Gas Safe, NICEIC/NAPIT or your scheme where the job needs it.'],
  ['Quote on real briefs', 'Jobs arrive with the scope, access and timing written down. Customers compare up to three checked quotes.'],
  ['Pay only if picked', 'One fixed match fee when a customer chooses your quote. Lose the job, pay nothing.'],
]

// What a sole trader needs to get checked: the same as a company, minus the company number.
const SOLE_CHECKS = [
  'Photo ID',
  'Public liability insurance certificate',
  'Gas Safe, NICEIC/NAPIT, OFTEC or HETAS, if your work needs it',
]

const NOTS = [
  'No sign-up fee or monthly subscription',
  'No paying for leads that go nowhere',
  'No percentage taken from the job',
  'No bidding war against unchecked traders',
  'No fake reviews: only customers confirming from their own inbox count on your record',
]

const TOOLS = [
  ['Quote links', 'Send any customer your quote with your checks shown. They accept from their own email.', '/business'],
  ['Scope locks & work records', 'Lock price and terms before work, get it signed off after. Builds your public record.', '/business'],
  ['Neighbour links', 'Offer nearby households a visit-day discount while you’re already on the street.', '/business'],
  ['CIS & VAT calculator', 'Labour, materials, CIS and reverse-charge VAT worked out in seconds.', '/tools/cis-vat-calculator'],
  ['Company status alerts', 'An email if a supplier or client’s company starts going under.', '/tools/company-watch'],
  ['Work agreement', 'Plain-English terms both sides confirm, ready to print.', '/tools/builder-contract'],
]

/** The founding offer line, only while places are left (lib/founding.ts). */
const foundingLine = (f: FoundingStatus | null, withCount: boolean) =>
  f && f.placesLeft > 0
    ? `Founding offer: the first ${f.places} trades pay no match fee on their first ${f.freeJobs} jobs.${withCount ? ` ${f.placesLeft} of ${f.places} places left.` : ''} One per business.`
    : ''

export type JoinHook = {
  code: string | null
  company: { number: string; name: string; trading: boolean; clean: boolean; label: string; lookups: number } | null
  demand: Demand[]
}

const hookTitle = 'max-w-3xl font-[\'Manrope\'] text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-balance text-[#263E34] sm:text-5xl'

/** The opening for a letter's hook, or null for the usual page. Every line is something we hold. */
function hookOpening(h: JoinHook) {
  const hook = h.code?.[0]
  const c = h.company
  if (hook === 'A' && h.demand.length) {
    const jobs = h.demand.slice(0, 4).map(d => `<li class="flex items-center justify-between gap-4 border-t border-[#DDE2D5] py-2.5 first:border-t-0"><span class="text-[15px] text-[#263E34]">${escapeHtml(d.service)} · ${escapeHtml(d.outward)}</span><span class="text-sm tabular-nums text-[#465245]">${d.count} waiting</span></li>`).join('')
    const total = h.demand.reduce((n, d) => n + d.count, 0)
    return { kicker: 'Jobs waiting near you', title: `Homeowners nearby have ${total} job${total === 1 ? '' : 's'} waiting for a checked trade.`, text: 'No lead fees: you pay one fixed fee only if a customer picks your quote. Leave your number and we’ll send you the briefs.', extra: `<ul class="max-w-xl rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-2">${jobs}</ul>` }
  }
  if (c && c.trading && c.lookups >= 3 && (hook === 'D' || !hook))
    return { kicker: 'People are checking you', title: `${c.lookups} people checked ${escapeHtml(c.name)} on Hobwell in the last 30 days.`, text: 'They’re homeowners looking you up before they hire. Leave a mobile or email so they can reach you, and get your ID and insurance checked so they see you’re checked.' }
  if (hook === 'B' && c?.clean) return { kicker: 'Your record on Hobwell', title: `${escapeHtml(c.name)} has a clean record on Hobwell.`, text: `From Companies House: ${escapeHtml(c.label.charAt(0).toLowerCase() + c.label.slice(1))}. That’s what homeowners see when they look you up before paying a deposit. Leave a mobile or email so their enquiries reach you directly.`, extra: '' }
  if (hook === 'B' || hook === 'C' || hook === 'D') return { kicker: 'You’re already on Hobwell', title: c ? `${escapeHtml(c.name)} already has a page on Hobwell.` : 'Your company already has a page on Hobwell.', text: 'Homeowners look companies up here before they pay a deposit. You don’t need to sign up to start: just tell us where to send enquiries.', extra: '' }
  return null
}

/** "Send me enquiries": one field (plus the company number when the letter didn't carry it), no account. */
function enquiryForm(h: JoinHook) {
  const c = h.company
  return `
        <section aria-labelledby="enquire-title" class="flex max-w-2xl flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 shadow-[0_18px_40px_-28px_rgba(35,62,50,0.4)] sm:p-6">
          <h2 id="enquire-title" class="text-xl font-normal tracking-tight">Send me enquiries</h2>
          <form id="enquire-form" class="flex flex-col gap-3" novalidate>
            <input type="hidden" name="code" value="${escapeHtml(h.code ?? '')}">
            ${c ? `<input type="hidden" name="number" value="${escapeHtml(c.number)}"><p class="text-sm text-[#465245]">For ${escapeHtml(c.name)} (company ${escapeHtml(c.number)})</p>` : `<label for="enquire-number" class="text-sm text-[#465245]">Your company number</label><input id="enquire-number" name="number" required maxlength="10" autocomplete="off" inputmode="text" placeholder="e.g. 12345678" class="min-h-11 rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] px-3.5 text-[15px] uppercase outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60">`}
            <label for="enquire-contact" class="text-sm text-[#465245]">Your mobile or email</label>
            <div class="flex flex-wrap gap-2">
              <input id="enquire-contact" name="contact" required maxlength="254" autocomplete="tel" placeholder="07… or you@business.co.uk" class="min-h-11 min-w-0 flex-1 rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] px-3.5 text-[15px] outline-none focus:border-[#929E73] focus:ring-4 focus:ring-[#DDE2D5]/60">
              <button type="submit" class="${button}">Send me enquiries${icon('arrow-right', 16)}</button>
            </div>
            <p id="enquire-status" role="status" aria-live="polite" class="text-sm text-[#7A2E22] empty:hidden"></p>
            <p class="text-xs leading-relaxed text-[#465245]">No account, no fee. We use this only to send you job enquiries and help you get checked. Jobs reach you once your ID and insurance are checked, which is what makes them worth having. Ask us to delete it any time: hello@hobwell.co.uk.</p>
          </form>
          <div id="enquire-done" hidden class="flex flex-col gap-3">
            <p class="text-[15px] leading-relaxed text-[#263E34]"><span id="enquire-name"></span> is on our list. Someone from Hobwell will be in touch today.</p>
            <p class="text-sm text-[#465245]">Use your company record with customers straight away:</p>
            <div class="flex flex-wrap gap-2">
              <a id="enquire-card" href="/" download class="${quiet}">${icon('download', 16)}Download your company card</a>
              <a id="enquire-page" href="/" class="${quiet}">${icon('external-link', 16)}Your company page</a>
              <a id="enquire-finish" href="${SIGN_UP}" class="${button}">Finish joining, about 2 minutes${icon('arrow-right', 16)}</a>
            </div>
          </div>
          <script>
            (() => {
              const form = document.getElementById('enquire-form');
              const status = document.getElementById('enquire-status');
              form.addEventListener('submit', async event => {
                event.preventDefault();
                status.textContent = '';
                const data = Object.fromEntries(new FormData(form));
                const button = form.querySelector('button[type=submit]');
                button.disabled = true;
                try {
                  const res = await fetch('/api/join/interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
                  const body = await res.json().catch(() => ({}));
                  if (!res.ok) {
                    status.textContent = body.error === 'contact' ? 'Please enter a UK mobile or an email address.' : body.error === 'number' ? 'We couldn’t find that company number on Companies House. Check it and try again.' : body.error === 'busy' ? 'Too many tries just now. Please try again in a little while.' : 'Something went wrong. Please try again, or email hello@hobwell.co.uk.';
                    return;
                  }
                  const n = encodeURIComponent(body.number);
                  document.getElementById('enquire-name').textContent = body.name;
                  document.getElementById('enquire-card').href = '/check/' + n + '/og';
                  document.getElementById('enquire-card').setAttribute('download', 'company-card-' + body.number + '.png');
                  document.getElementById('enquire-page').href = '/check/' + n;
                  document.getElementById('enquire-finish').href = '/sign-up?as=trade&claim=' + n;
                  form.hidden = true;
                  document.getElementById('enquire-done').hidden = false;
                  window.va?.('event', { name: 'Enquiries requested', data: { hook: data.code ? String(data.code)[0] : 'site' } });
                } finally {
                  button.disabled = false;
                }
              });
            })();
          </script>
        </section>`
}

export function joinBody(qr: string, founding: FoundingStatus | null = null, hook: JoinHook = { code: null, company: null, demand: [] }) {
  const offer = foundingLine(founding, true)
  const opening = hookOpening(hook)
  const steps = STEPS.map(([t, d], i) => `<li class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5"><span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#244B3D] text-sm text-[#FFFFFF]">${i + 1}</span><span class="text-[15px] text-[#263E34]">${escapeHtml(t)}</span><span class="text-sm leading-relaxed text-[#465245]">${escapeHtml(d)}</span></li>`).join('')
  const fees = FEES.map(([label, pence]) => `<tr class="border-t border-[#DDE2D5] first:border-t-0"><td class="px-4 py-2.5 text-[15px]">${label}</td><td class="px-4 py-2.5 text-right text-[15px] tabular-nums text-[#244B3D]">${pounds(pence)}</td></tr>`).join('')
  const nots = NOTS.map(n => `<li class="flex items-start gap-3 text-[15px] leading-relaxed">${icon('x', 16, 'mt-1 text-[#929E73]')}<span>${escapeHtml(n)}</span></li>`).join('')
  const tools = TOOLS.map(([t, d, href]) => `<li><a href="${href}" class="flex h-full flex-col gap-1 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 transition hover:border-[#929E73]"><span class="text-[15px] text-[#263E34]">${escapeHtml(t)}</span><span class="text-sm leading-relaxed text-[#465245]">${escapeHtml(d)}</span></a></li>`).join('')
  return `
      <div class="flex flex-col gap-10 py-10">
        ${opening
          ? `<header class="flex flex-col gap-4"><p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>${opening.kicker}</p><h1 class="${hookTitle}">${opening.title}</h1><p class="max-w-2xl text-pretty text-lg leading-relaxed text-[#465245]">${opening.text}</p>${opening.extra}</header>`
          : header('For tradespeople in and around High Wycombe', 'Win local work on your record, not your ad spend.', 'Homeowners send Hobwell a clear brief. Only businesses whose ID and insurance we’ve checked can quote. You pay nothing to join, nothing per lead, and nothing at all unless a customer picks you.')}
        ${enquiryForm(hook)}
        <div class="flex flex-wrap gap-3">
          <a href="${SIGN_UP}" class="${button}">Join free${icon('arrow-right', 16)}</a>
          <a href="/join/try" class="${quiet}">${icon('eye', 16)}Try it first, no account</a>
          <a href="/join/flyer" class="${quiet}">${icon('printer', 16)}Printable flyer</a>
        </div>
        ${offer ? `<p class="flex max-w-2xl items-start gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#263E34]">${icon('award', 20, 'mt-0.5 text-[#244B3D]')}<span>${escapeHtml(offer)} Your place is confirmed automatically when a customer first chooses you.</span></p>` : ''}

        <section aria-labelledby="join-how" class="flex flex-col gap-4">
          <h2 id="join-how" class="text-lg font-normal tracking-tight">How it works</h2>
          <ol class="grid gap-3 sm:grid-cols-3">${steps}</ol>
        </section>

        <section aria-labelledby="join-standard" class="flex flex-col gap-4">
          <div class="flex max-w-2xl flex-col gap-2">
            <h2 id="join-standard" class="text-lg font-normal tracking-tight">The Hobwell standard</h2>
            <p class="text-[15px] leading-relaxed text-[#465245]">Every business on Hobwell meets the same rules, and your public record shows customers you do. They’re enforced by the site itself, so nobody gets in, or stays in, without them. The company record rule is only for limited companies.</p>
          </div>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${STANDARD.map(s => `<li class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5">${icon(s.icon, 20, 'text-[#244B3D]')}<span class="text-[15px] text-[#263E34]">${escapeHtml(s.title)}</span><span class="text-sm leading-relaxed text-[#465245]">${escapeHtml(s.rule)} ${escapeHtml(s.how)}</span></li>`).join('')}</ul>
          <a href="/rules#standard" class="${link} w-fit text-sm">How each rule is enforced</a>
        </section>

        <section aria-labelledby="join-sole" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-6 sm:flex-row sm:items-start sm:gap-8 sm:p-8">
          <div class="flex max-w-xl flex-col gap-3">
            <h2 id="join-sole" class="text-lg font-normal tracking-tight">Sole trader? You’re just as welcome.</h2>
            <p class="text-[15px] leading-relaxed text-[#465245]">You don’t need a limited company or a company number. We check the same things for everyone, and once you’re checked, your Hobwell record shows customers exactly what we verified and when. Being a sole trader is never a mark against you.</p>
          </div>
          <ul class="flex flex-col gap-2.5 sm:min-w-64">${SOLE_CHECKS.map(c => `<li class="flex items-start gap-3 text-[15px] leading-relaxed">${icon('circle-check', 16, 'mt-1 shrink-0 text-[#244B3D]')}<span>${escapeHtml(c)}</span></li>`).join('')}</ul>
        </section>

        <div class="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="join-fees" class="flex flex-col gap-4">
            <h2 id="join-fees" class="text-lg font-normal tracking-tight">The only fee</h2>
            <div class="overflow-hidden rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF]">
              <table class="w-full"><caption class="sr-only">Match fee by job size</caption><tbody>${fees}</tbody></table>
              <p class="border-t border-[#DDE2D5] bg-[#F0F3E9] px-4 py-3 text-sm text-[#263E34]">Charged once, when the customer picks you. You keep the whole job price.</p>
            </div>
          </section>
          <section aria-labelledby="join-nots" class="flex flex-col gap-4">
            <h2 id="join-nots" class="text-lg font-normal tracking-tight">What you won’t get</h2>
            <ul class="flex flex-col gap-2.5">${nots}</ul>
          </section>
        </div>

        <section aria-labelledby="join-pass" class="flex flex-col gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 id="join-pass" class="text-lg font-normal tracking-tight">Too busy for a job? Pass it on.</h2>
          <p class="max-w-2xl text-[15px] leading-relaxed text-[#465245]">Fully booked, or asked for work outside your trade? Instead of “sorry, can’t help”, give the customer your Pass it on link. They describe the job, and checked local professionals quote for it.</p>
          <ul class="grid gap-3 text-sm leading-relaxed text-[#263E34] sm:grid-cols-3">
            <li class="rounded-xl bg-[#F0F3E9] p-4">If the job goes ahead with another Hobwell trade, you get half of the fee they pay as credit off your own next fees. Up to four credits a month.</li>
            <li class="rounded-xl bg-[#F0F3E9] p-4">The customer chooses who to hire, and their details stay private. You only see how many jobs you’ve passed on.</li>
            <li class="rounded-xl bg-[#F0F3E9] p-4">Your link appears in your trade account once Hobwell has checked your ID. It costs nothing to use.</li>
          </ul>
        </section>

        <section aria-labelledby="join-tools" class="flex flex-col gap-4">
          <h2 id="join-tools" class="text-lg font-normal tracking-tight">Free tools, for your own customers too</h2>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${tools}</ul>
        </section>

        <section aria-labelledby="join-cta" class="flex flex-col items-start gap-5 rounded-2xl bg-[#244B3D] p-6 text-[#EEF1DF] sm:flex-row sm:items-center sm:p-8">
          <div class="h-28 w-28 shrink-0 rounded-xl bg-[#FFFFFF] p-2" aria-hidden="true">${qr}</div>
          <div class="flex flex-col gap-3">
            <h2 id="join-cta" class="text-2xl font-normal tracking-tight text-[#FFFFFF]">Join free today</h2>
            <p class="text-[15px] leading-relaxed">Have your photo ID and insurance certificate to hand. Questions? <a href="mailto:hello@hobwell.co.uk" class="underline underline-offset-4">hello@hobwell.co.uk</a></p>
            <a href="${SIGN_UP}" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFFFFF] px-5 py-3 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">Join Hobwell${icon('arrow-right', 16)}</a>
          </div>
        </section>
        <p class="text-sm text-[#465245]">Sharing this with someone? Send them <a href="/join" class="${link}">hobwell.co.uk/join</a>, or print the <a href="/join/flyer" class="${link}">A4 flyer</a>.</p>
      </div>`
}

/** The printable A4 flyer: standalone, so it prints the same in every browser. */
export function flyerHtml(qr: string, origin: string, founding: FoundingStatus | null = null) {
  const offer = foundingLine(founding, false)
  const fees = FEES.map(([label, pence]) => `<tr><td>${label}</td><td>${pounds(pence)}</td></tr>`).join('')
  const steps = STEPS.map(([t, d], i) => `<div class="step"><b>${i + 1}. ${escapeHtml(t)}</b><p>${escapeHtml(d)}</p></div>`).join('')
  const nots = NOTS.map(n => `<li>${escapeHtml(n)}</li>`).join('')
  const tools = TOOLS.map(([t, d]) => `<div><b>${escapeHtml(t)}</b>${escapeHtml(d)}</div>`).join('')
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hobwell for tradespeople: printable flyer</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${origin}/join">
<link rel="preload" href="/hobwell/vendor/fonts/dm-sans-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/hobwell/vendor/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/hobwell/vendor/fonts.css?v=8666157c">
<style>
  :root { --green: #244B3D; --green-deep: #1B3B30; --sage: #929E73; --wash: #F0F3E9; --paper: #FAF9F6; --ink: #263E34; --muted: #465245; --line: #DDE2D5; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #E9ECE3; color: var(--ink); font-family: 'DM Sans', sans-serif; font-size: 14px; line-height: 1.5; padding: 24px 12px; }
  .sheet { background: var(--paper); max-width: 210mm; margin: 0 auto; box-shadow: 0 6px 30px rgba(38, 62, 52, 0.12); display: flex; flex-direction: column; }
  h1, h2, h3, .step b { font-family: 'Manrope', sans-serif; font-weight: 600; letter-spacing: -0.01em; }
  .brand { font-family: 'DM Sans', 'DM Sans Fallback', sans-serif; font-variation-settings: 'opsz' 14; font-weight: 650; letter-spacing: -0.035em; }
  .top { background: var(--green-deep); color: #EEF1DF; padding: 18px 30px 16px; display: flex; flex-direction: column; gap: 11px; }
  .brand { font-size: 20px; color: #fff; } .brand span { color: #D8C796; }
  .eyebrow { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #C9D1B4; }
  h1 { font-size: 30px; line-height: 1.12; color: #fff; text-wrap: balance; }
  .lede { font-size: 15px; max-width: 46ch; color: #E2E7D6; }
  .body { padding: 14px 30px 6px; display: flex; flex-direction: column; gap: 14px; }
  .offer { margin: 12px 30px 0; padding: 9px 16px; border-radius: 12px; background: var(--wash); border: 1px solid var(--sage); font-size: 14px; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; }
  .offer b { font-family: 'Manrope', sans-serif; font-weight: 600; color: var(--green); }
  @media (max-width: 640px) { .offer { margin: 14px 18px 0; } }
  h2 { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
  .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 10px; }
  .step { border: 1px solid var(--line); border-radius: 12px; padding: 14px; background: #fff; display: flex; flex-direction: column; gap: 6px; }
  .step b { font-size: 15px; color: var(--green); } .step p { color: var(--muted); font-size: 13px; }
  .split { display: grid; grid-template-columns: 1.05fr 1fr; gap: 16px; }
  .fees { margin-top: 10px; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: #fff; }
  .fees table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  .fees td { padding: 8px 14px; border-top: 1px solid var(--line); } .fees tr:first-child td { border-top: 0; }
  .fees td:last-child { text-align: right; font-family: 'Manrope', sans-serif; font-weight: 600; color: var(--green); font-variant-numeric: tabular-nums; }
  .fees .note { padding: 10px 14px; background: var(--wash); font-size: 12.5px; border-top: 1px solid var(--line); }
  .nots { margin-top: 10px; display: flex; flex-direction: column; gap: 7px; }
  .nots li { list-style: none; display: flex; gap: 9px; align-items: baseline; font-size: 13.5px; }
  .nots li::before { content: ''; flex: 0 0 auto; width: 7px; height: 7px; border-radius: 50%; background: var(--sage); transform: translateY(-1px); }
  .free { margin-top: 10px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 18px; }
  .free div { font-size: 13px; color: var(--muted); } .free div b { display: block; color: var(--ink); font-weight: 500; font-size: 13.5px; }
  .cta { margin: 6px 30px 14px; padding: 16px 18px; border-radius: 14px; background: var(--wash); display: flex; gap: 18px; align-items: center; }
  .qr { flex: 0 0 auto; width: 92px; height: 92px; background: #fff; border-radius: 8px; padding: 6px; } .qr svg { width: 100%; height: 100%; display: block; }
  .cta h3 { font-size: 18px; color: var(--green-deep); } .cta p { font-size: 13.5px; }
  .url { font-family: 'Manrope', sans-serif; font-weight: 600; color: var(--green); font-size: 15px; }
  .foot { padding: 0 30px 16px; font-size: 11.5px; color: var(--muted); display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .bar { max-width: 210mm; margin: 0 auto 12px; display: flex; justify-content: space-between; gap: 8px; }
  .bar a, .bar button { font: 500 13px 'DM Sans', sans-serif; border-radius: 999px; padding: 9px 16px; cursor: pointer; text-decoration: none; }
  .bar a { color: var(--green); background: #fff; border: 1px solid var(--line); } .bar button { background: var(--green); color: #fff; border: 0; }
  @media (max-width: 640px) { .top, .body { padding-left: 18px; padding-right: 18px; } h1 { font-size: 25px; } .steps, .split, .free { grid-template-columns: 1fr; } .cta { margin: 8px 18px 22px; flex-direction: column; align-items: flex-start; } .foot { padding: 0 18px 20px; } }
  @page { size: A4; margin: 0; }
  @media print { body { background: none; padding: 0; } .bar { display: none; } .sheet { box-shadow: none; max-width: none; width: 210mm; min-height: 297mm; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="bar"><a href="/join">Back to hobwell.co.uk/join</a><button type="button" id="print">Print or save as PDF</button></div>
  <main class="sheet">
    <header class="top">
      <div class="brand">hobwell<span>.</span></div>
      <p class="eyebrow">For tradespeople in and around High Wycombe</p>
      <h1>Win local work on your record, not your ad spend.</h1>
      <p class="lede">Homeowners send Hobwell a clear brief. Only businesses whose ID and insurance we’ve checked can quote. You pay nothing to join, nothing per lead, and nothing at all unless a customer picks you.</p>
    </header>
    ${offer ? `<p class="offer"><b>Founding offer</b>${escapeHtml(offer.replace(/^Founding offer: the /, 'The '))}</p>` : ''}
    <div class="body">
      <section><h2>How it works</h2><div class="steps">${steps}</div></section>
      <div class="split">
        <section><h2>The only fee</h2><div class="fees"><table>${fees}</table><p class="note">Charged once, when the customer picks you. You keep the whole job price.</p></div></section>
        <section><h2>What you won’t get</h2><ul class="nots">${nots}</ul></section>
      </div>
      <section><h2>Free tools, for your own customers too</h2><div class="free">${tools}</div></section>
    </div>
    <section class="cta">
      <div class="qr" aria-hidden="true">${qr}</div>
      <div><h3>Join free today</h3><p>Have your photo ID and insurance certificate to hand. Sole traders welcome: no company number needed.</p><p class="url">hobwell.co.uk/join</p></div>
    </section>
    <footer class="foot"><span>Questions? hello@hobwell.co.uk</span><span>Hobwell · Checked local tradespeople · hobwell.co.uk</span></footer>
  </main>
  <script>document.getElementById('print').addEventListener('click', () => print());</script>
</body>
</html>`
}
