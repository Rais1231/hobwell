import 'server-only'
import { SERVICES } from '@/lib/credentials'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { escapeHtml as e } from '@/lib/page-template'
import { shellPage } from '@/lib/pages/shell'
import type { Demand } from '@/lib/recruitment'

// /jobs-waiting on the new design (runs/2027-01-01-companies-jobs-pages.md). Same data and behaviour as
// lib/pages/jobs-waiting.ts (kept for rollback): counts only, never a homeowner's words, name or address; the job
// alert sign-up posts to /api/job-alerts exactly as before. Evidence (Google UK suggestions): "free leads for
// tradesmen", "how to get more plumbing jobs". Facts checked: lib/recruitment.ts (14-day window, confirm first,
// at most once a day, one-click unsubscribe), lib/matching.ts (jobs offered again when a business passes its
// checks, and daily), lib/match-fees.ts.

const ago = (d: Date) => {
  const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000))
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}

function demandTable(demand: Demand[]) {
  if (!demand.length) return '<p>Right now, every recent job has a checked business. Sign up for alerts below and we’ll tell you when one near you doesn’t.</p>'
  const rows = demand.map(d => `<tr><th scope="row">${e(d.outward)}</th><td>${e(d.service)}</td><td class="num-cell">${d.count}</td><td class="num-cell">${e(ago(d.oldest))}</td></tr>`).join('')
  return `<div class="table-wrap">
            <table class="data-table">
              <caption class="sr-only">Jobs waiting by postcode district and job type</caption>
              <thead><tr><th scope="col">Area</th><th scope="col">Job</th><th scope="col" class="num-cell">Waiting</th><th scope="col" class="num-cell">Oldest</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`
}

function alertForm() {
  const options = SERVICES.map(s => `<option value="${e(s)}">${e(s)}</option>`).join('')
  return `
          <form id="alert-form" class="stack gap-3" novalidate>
            <div class="field">
              <label for="alert-email">Your email</label>
              <p class="error" id="alert-email-error" role="alert">Error: enter an email address, like name@example.com</p>
              <input id="alert-email" type="email" required maxlength="254" autocomplete="email" spellcheck="false" aria-describedby="alert-email-error">
            </div>
            <div class="field">
              <label for="alert-service">Your trade</label>
              <select id="alert-service">${options}</select>
            </div>
            <div class="field">
              <label for="alert-districts">Postcode areas you cover</label>
              <p class="hint" id="alert-districts-hint">The first part of the postcode, like HP11 or HP13. Up to 20, separated by commas.</p>
              <p class="error" id="alert-districts-error" role="alert">Error: enter postcode areas like HP11 or HP13, separated by commas</p>
              <input id="alert-districts" type="text" required maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="alert-districts-hint alert-districts-error">
            </div>
            <div><button type="submit" class="btn btn-secondary">Get job alerts</button></div>
            <p id="alert-status" class="hint" role="status"></p>
            <p class="small">We email you a link to confirm first. After that, at most 1 email a day, only when there’s a new job nobody is free for. Every alert has a link to stop them. <a class="link" href="/privacy">How we use your information</a></p>
          </form>
          <script>
            (() => {
              const $ = id => document.getElementById(id);
              const form = $('alert-form');
              const status = $('alert-status');
              const button = form.querySelector('button[type=submit]');
              const DISTRICT = /^[A-Z]{1,2}\\d[A-Z\\d]?$/;
              const showError = (id, on) => { $(id).closest('.field').classList.toggle('has-error', on); $(id).setAttribute('aria-invalid', String(on)); };
              form.addEventListener('submit', async event => {
                event.preventDefault();
                const email = $('alert-email').value.trim();
                const service = $('alert-service').value;
                const districts = [...new Set($('alert-districts').value.toUpperCase().split(/[\\s,]+/).filter(Boolean))];
                const badEmail = !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email);
                const badDistricts = !districts.length || districts.length > 20 || districts.some(d => !DISTRICT.test(d));
                showError('alert-email', badEmail);
                showError('alert-districts', badDistricts);
                if (badEmail || badDistricts) { status.textContent = ''; $(badEmail ? 'alert-email' : 'alert-districts').focus(); return; }
                button.disabled = true;
                status.textContent = 'Sending…';
                try {
                  const res = await fetch('/api/job-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, service, districts }) });
                  if (res.status === 429) throw new Error('Too many sign-ups right now. Try again in a few minutes.');
                  if (res.status === 403) throw new Error('We couldn’t confirm you’re a person. Refresh the page and try again.');
                  if (!res.ok) throw new Error('That didn’t work. Check the details and try again.');
                  form.reset();
                  status.textContent = 'Nearly done: check your inbox and click the link to confirm.';
                } catch (error) {
                  status.textContent = error.message;
                } finally {
                  button.disabled = false;
                }
              });
            })();
          </script>`
}

export function jobsWaitingPage(demand: Demand[]) {
  const total = demand.reduce((sum, d) => sum + d.count, 0)
  const fees = Object.values(MATCH_FEE_BANDS).map(b => `£${b.pence / 100}`)
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">For trades</p>
          <h1 id="page-title" class="h1 h1--result">${total ? `${total} ${total === 1 ? 'job is' : 'jobs are'} waiting for a checked business` : 'Jobs waiting for a checked business'}</h1>
          <p class="lead">Real jobs homeowners posted on Hobwell in the last 2 weeks, that no checked business nearby was free to take.</p>
          <p>Join free and get your ID and insurance checked. As soon as you pass, jobs like these are sent to you. Seeing and quoting for jobs is free. You pay one fixed fee (${fees[0]} to ${fees[fees.length - 1]}, by job size) only when a customer chooses you.</p>
          <div class="qc-actions">
            <a class="btn btn-main" href="/business">Join Hobwell free</a>
            <a class="link link-tap" href="#alerts">Get job alerts instead</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="waiting-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="waiting-title" class="h2">Where jobs are waiting</h2>
          ${demandTable(demand)}
          <p class="small">We only show the job type and postcode district, never anything about the homeowner. Waiting jobs are offered again every day for 2 weeks.</p>
        </div>
      </div>
    </section>

    <section id="alerts" class="section section--short tint" aria-labelledby="alerts-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="alerts-title" class="h2">Not ready to join? Get job alerts</h2>
          <p>Tell us your trade and the areas you cover. When a homeowner there posts a job nobody is free for, we’ll email you. Then you can decide if Hobwell is worth joining.</p>
          ${alertForm()}
        </div>
      </div>
    </section>`

  return shellPage({
    title: total ? `${total} jobs waiting for checked trades near you | Hobwell` : 'Jobs waiting for checked trades | Hobwell',
    description: 'Real jobs homeowners posted on Hobwell that no checked business nearby was free to take, by trade and postcode area. Free to join and quote, with a fixed fee only when you’re chosen.',
    path: '/jobs-waiting',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Jobs waiting' }],
    body,
  })
}
