import 'server-only'
import type { AgreementView } from '@/lib/agreements'
import { escapeHtml } from '@/lib/page-template'
import { agreementDocHtml } from '@/lib/pages/micro-tools'
import { shellPage } from '@/lib/pages/shell'

// The private record of a logged home work agreement, /a/<id>, on the new design (runs/2026-12-31-agreement-record.md).
// Same behaviour as agreementRecordBody in lib/pages/micro-tools.ts (kept for rollback): confirm with an emailed
// link, ask for a link, payment stage ticks, print. The clauses come from agreementDocHtml, so they match exactly
// what was printed and logged. Order (chapter 30, three tiers): who has confirmed, what you can do now, the stages,
// then the agreement itself.

const e = escapeHtml
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null)
const gbp = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

const PRINT_STYLE = `<style>@media print { body * { visibility: hidden !important; } #agreement-doc, #agreement-doc * { visibility: visible !important; } #agreement-doc { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0; } }</style>`

const emailField = (id: string, label: string) => `
            <div class="field">
              <label for="${id}">${label}</label>
              <input id="${id}" type="email" maxlength="254" autocomplete="email" spellcheck="false">
            </div>`

const roleField = (id: string, label: string) => `
            <div class="field">
              <label for="${id}">${label}</label>
              <select id="${id}"><option value="customer">The customer</option><option value="business">The business</option></select>
            </div>`

export function agreementRecordPage(a: AgreementView, confirmRole: 'customer' | 'business' | null, token: string) {
  const both = Boolean(a.customer.confirmedAt && a.business.confirmedAt)
  const open = (['customer', 'business'] as const).filter(r => !a[r].confirmedAt)

  const side = (role: 'customer' | 'business') => {
    const s = a[role]
    const name = role === 'customer' ? a.customerName : a.businessName
    const state = s.confirmedAt
      ? `<span class="badge is-clear">Confirmed on ${when(s.confirmedAt)}</span>`
      : `<span class="badge is-ask">${s.pending ? 'Email sent, not confirmed yet' : 'Not confirmed yet'}</span>`
    return `<div><dt>${role === 'customer' ? 'Customer' : 'Business'}: ${e(name)}</dt><dd>${state}</dd></div>`
  }

  const confirmBox =
    confirmRole && !a[confirmRole].confirmedAt
      ? `<section class="stack gap-2 tier-block" aria-labelledby="confirm-title">
            <h2 id="confirm-title" class="h3">Confirm as the ${confirmRole}, ${e(confirmRole === 'customer' ? a.customerName : a.businessName)}</h2>
            <p>Read the agreement below first. When you confirm, this record shows that you agreed, and when.</p>
            <div><button type="button" id="rec-confirm" class="btn btn-main" data-token="${e(token)}">I confirm I agree</button></div>
            <p id="rec-confirm-status" class="hint" role="status"></p>
          </section>`
      : ''

  const askBox =
    !confirmBox && open.length
      ? `<section class="stack gap-2 tier-block" aria-labelledby="ask-title">
            <h2 id="ask-title" class="h3">Are you the ${open.length === 1 ? open[0] : 'customer or the business'}?</h2>
            <p>Read the agreement below, then confirm it from your own inbox. Use the email the agreement was made with, if one was given.</p>
            <form id="rec-ask" class="stack gap-2" novalidate>
              ${open.length > 1 ? roleField('rec-role', 'I’m') : `<input type="hidden" id="rec-role" value="${open[0]}">`}
              ${emailField('rec-email', 'Your email')}
              <div><button type="submit" class="btn btn-main">Email me a link</button></div>
              <p id="rec-ask-status" class="hint" role="status"></p>
            </form>
          </section>`
      : ''

  const stages = a.stages ?? []
  const actRole = both && confirmRole && a[confirmRole].confirmedAt ? confirmRole : null
  const paidPence = stages.reduce((n, s, i) => n + (a.stageMarks[i]?.paidAt ? s.pence : 0), 0)
  const stageItem = (s: { label: string; pence: number }, i: number) => {
    const m = a.stageMarks[i] ?? {}
    const mark = (on: string | undefined, yes: string, no: string) =>
      on ? `<span class="badge is-clear">${yes} ${when(on)}</span>` : `<span class="badge">${no}</span>`
    const action =
      actRole === 'business' && !m.readyAt
        ? `<div><button type="button" data-stage="${i}" class="btn btn-secondary btn-sm">Mark ready to be paid<span class="sr-only">: ${e(s.label)}</span></button></div>`
        : actRole === 'customer' && !m.paidAt
          ? m.readyAt
            ? `<div><button type="button" data-stage="${i}" class="btn btn-secondary btn-sm">Mark as paid<span class="sr-only">: ${e(s.label)}</span></button></div>`
            : `<p class="hint">You can mark it paid once the business says it’s ready.</p>`
          : ''
    return `<li class="stack gap-1">
              <p class="h4">${i + 1}. ${e(s.label)}, ${gbp(s.pence)}</p>
              <p class="badge-row">${mark(m.readyAt, 'Ready to be paid', 'Not ready yet')} ${mark(m.paidAt, 'Paid', 'Not paid yet')}</p>
              ${action}
            </li>`
  }
  const stagesBox = stages.length
    ? `<section class="stack gap-2 tier-block" aria-labelledby="stages-title">
            <h2 id="stages-title" class="h3">Payment stages</h2>
            <p><strong>${gbp(paidPence)} of ${gbp(a.pricePence)} paid.</strong> ${both ? 'The business marks each stage ready to be paid. Then the customer can mark it paid. Ticks can’t be undone, and the other side gets an email each time.' : 'When both sides have confirmed, you each tick off the stages here.'}</p>
            <ol class="stage-list">${stages.map(stageItem).join('')}</ol>
            ${
              actRole
                ? `<p id="stage-status" class="hint" role="status"></p>`
                : both
                  ? `<form id="stage-ask" class="stack gap-2" novalidate>
              <p>To tick a stage, get a link sent to the email you confirmed with.</p>
              ${roleField('stage-role', 'I’m')}
              ${emailField('stage-email', 'The email you confirmed with')}
              <div><button type="submit" class="btn btn-secondary">Email me a link</button></div>
              <p id="stage-ask-status" class="hint" role="status"></p>
            </form>`
                  : ''
            }
          </section>`
    : ''

  const body = `
    ${PRINT_STYLE}
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">Logged on Hobwell</p>
          <h1 id="page-title" class="h1 h1--result">${both ? 'Agreed by both sides' : 'Home work agreement'}</h1>
          <p class="lead">Logged on ${when(a.createdAt)}. The terms can’t be changed. Only people with this link can see it.</p>
          <dl class="rows rows--long" aria-label="Who has confirmed">${side('customer')}${side('business')}</dl>
          ${confirmBox}${askBox}${stagesBox}
        </div>
      </div>
    </section>

    <section class="section section--short tint" aria-label="The agreement">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          ${agreementDocHtml(a, 'new')}
          <p><button type="button" id="rec-print" class="plain link link-tap">Print or save as PDF</button></p>
        </div>
      </div>
    </section>`

  const script = `<script>
  (() => {
    const id = ${JSON.stringify(a.id)};
    const $ = x => document.getElementById(x);
    const validEmail = v => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v);
    $('rec-print').addEventListener('click', () => print());
    const confirm = $('rec-confirm');
    confirm?.addEventListener('click', async () => {
      confirm.disabled = true;
      const status = $('rec-confirm-status');
      status.textContent = 'Confirming…';
      const res = await fetch('/api/agreements/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: confirm.dataset.token }) }).catch(() => null);
      if (res && res.ok) { location.replace('/a/' + id); return; }
      status.textContent = 'This link has expired or was already used. Reload the page without it to ask for a new one.';
      confirm.disabled = false;
    });
    const token = ${JSON.stringify(actRole ? token : '')};
    document.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', async () => {
      const status = $('stage-status');
      document.querySelectorAll('[data-stage]').forEach(x => (x.disabled = true));
      status.textContent = 'Saving…';
      const res = await fetch('/api/agreements/stage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, stage: Number(b.dataset.stage) }) }).catch(() => null);
      if (res && res.ok) { location.reload(); return; }
      const body = res ? await res.json().catch(() => ({})) : {};
      status.textContent = body.error === 'expired' ? 'This link has expired. Ask for a new one on this page.' : body.error === 'already-marked' ? 'That stage is already ticked.' : body.error === 'not-ready' ? 'The business hasn’t marked that stage ready yet.' : 'That didn’t work. Try again.';
      document.querySelectorAll('[data-stage]').forEach(x => (x.disabled = false));
    }));
    $('stage-ask')?.addEventListener('submit', async event => {
      event.preventDefault();
      const status = $('stage-ask-status');
      const email = $('stage-email').value.trim();
      if (!validEmail(email)) { status.textContent = 'Enter an email address, like name@example.com.'; $('stage-email').focus(); return; }
      const res = await fetch('/api/agreements/stage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, role: $('stage-role').value, email }) }).catch(() => null);
      status.textContent = res && res.ok ? 'If that’s the email this side confirmed with, a link is on its way.' : res && res.status === 429 ? 'Too many tries right now. Try again later.' : 'That didn’t work. Try again.';
    });
    $('rec-ask')?.addEventListener('submit', async event => {
      event.preventDefault();
      const status = $('rec-ask-status');
      const email = $('rec-email').value.trim();
      if (!validEmail(email)) { status.textContent = 'Enter an email address, like name@example.com.'; $('rec-email').focus(); return; }
      const ERRORS = { 'bot-detected': 'We couldn’t confirm you’re a person. Refresh the page and try again.', taken: 'This side is already waiting for another email to confirm. Use that address, or ask the person who made the agreement.', 'same-person': 'That’s the other side’s email. Each side confirms with their own.', 'already-confirmed': 'That side has already confirmed.', 'rate-limited': 'Too many tries right now. Try again later.' };
      const res = await fetch('/api/agreements/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, role: $('rec-role').value, email }) }).catch(() => null);
      const body = res ? await res.json().catch(() => ({})) : {};
      status.textContent = res && res.ok ? 'If that email can confirm for this side, a link is on its way. Check your inbox.' : (ERRORS[body.error] || 'That didn’t work. Try again.');
    });
  })();
</script>`

  return shellPage({
    title: `Work agreement: ${a.customerName} and ${a.businessName} | Hobwell`,
    description: 'A home work agreement logged on Hobwell.',
    path: `/a/${a.id}`,
    noindex: true,
    body,
    scripts: script,
  })
}
