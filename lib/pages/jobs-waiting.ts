import 'server-only'
import { SERVICES } from '@/lib/credentials'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import type { Demand } from '@/lib/recruitment'

// /jobs-waiting: how many homeowners are waiting for a checked professional, by service and postcode district.
// Counts only, never a customer's words, name or address. Plus the job alert sign-up for tradespeople.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const ago = (d: Date) => {
  const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000))
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}

function demandTable(demand: Demand[]) {
  if (!demand.length) {
    return `<p class="mt-4 max-w-2xl rounded-xl border border-dashed border-[#EADFC6] p-5 text-[15px] leading-relaxed text-[#3F5C53]">Right now every recent job has a checked professional. Sign up below and we’ll tell you when one near you doesn’t.</p>`
  }
  const rows = demand
    .map(d => `<tr class="border-b border-[#EADFC6]"><td class="py-3 pr-4 tabular-nums text-[#1E4A3E]">${escapeHtml(d.outward)}</td><td class="py-3 pr-4">${escapeHtml(d.service)}</td><td class="py-3 pr-4 text-right tabular-nums">${d.count}</td><td class="hidden py-3 text-right text-[#3F5C53] sm:table-cell">${escapeHtml(ago(d.oldest))}</td></tr>`)
    .join('')
  return `
        <table class="mt-6 w-full max-w-3xl text-left text-[15px]">
          <caption class="sr-only">Jobs waiting by postcode district and service</caption>
          <thead><tr class="border-b border-[#EADFC6] text-sm text-[#3F5C53]"><th scope="col" class="py-3 pr-4 font-normal">Area</th><th scope="col" class="py-3 pr-4 font-normal">Job</th><th scope="col" class="py-3 pr-4 text-right font-normal">Waiting</th><th scope="col" class="hidden py-3 text-right font-normal sm:table-cell">Oldest</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`
}

function alertForm() {
  const options = SERVICES.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')
  const field = 'w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1E4A3E] outline-none transition focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'
  return `
        <form id="alert-form" novalidate class="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="alert-email" class="text-sm text-[#3F5C53]">Your email</label>
            <input id="alert-email" type="email" required maxlength="254" autocomplete="email" class="mt-1.5 ${field}">
          </div>
          <div>
            <label for="alert-service" class="text-sm text-[#3F5C53]">Your trade</label>
            <select id="alert-service" class="mt-1.5 ${field}">${options}</select>
          </div>
          <div>
            <label for="alert-districts" class="text-sm text-[#3F5C53]">Postcode areas you cover</label>
            <input id="alert-districts" type="text" required maxlength="200" placeholder="HP11, HP12, HP13" aria-describedby="alert-districts-help" class="mt-1.5 uppercase placeholder:normal-case ${field}">
            <p id="alert-districts-help" class="mt-1.5 text-xs text-[#3F5C53]">The first part of the postcode, up to 20, separated by commas.</p>
          </div>
          <div class="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
            <button type="submit" class="inline-flex w-fit items-center gap-2 rounded-xl bg-[#1E4A3E] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#16302A] disabled:opacity-60">${icon('bell', 16)}Get job alerts</button>
            <p id="alert-status" role="status" class="text-sm text-[#3F5C53]"></p>
          </div>
          <p class="text-xs leading-relaxed text-[#3F5C53] sm:col-span-2">We’ll email you a link to confirm first. Then at most one email a day, only when there’s a new job nobody is free for. Unsubscribe in one click from any alert. See our <a href="/privacy" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">privacy notice</a>.</p>
        </form>
        <script>
          (() => {
            const form = document.getElementById('alert-form');
            const status = document.getElementById('alert-status');
            const button = form.querySelector('button[type=submit]');
            const DISTRICT = /^[A-Z]{1,2}\\d[A-Z\\d]?$/;
            form.addEventListener('submit', async event => {
              event.preventDefault();
              const email = document.getElementById('alert-email').value.trim();
              const service = document.getElementById('alert-service').value;
              const districts = [...new Set(document.getElementById('alert-districts').value.toUpperCase().split(/[\\s,]+/).filter(Boolean))];
              if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { status.textContent = 'Enter a valid email address.'; return; }
              if (!districts.length || districts.length > 20 || districts.some(d => !DISTRICT.test(d))) { status.textContent = 'Enter postcode areas like HP11 or HP13, separated by commas.'; return; }
              button.disabled = true;
              status.textContent = 'Sending…';
              try {
                const res = await fetch('/api/job-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, service, districts }) });
                if (res.status === 429) throw new Error('Too many sign-ups just now. Please try again in a few minutes.');
                if (res.status === 403) throw new Error('We couldn’t confirm you’re a person. Please refresh the page and try again.');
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

export async function jobsWaitingPage(demand: Demand[], origin: string) {
  const template = await loadTemplate('town')
  const total = demand.reduce((sum, d) => sum + d.count, 0)
  const body = `
      <nav aria-label="Breadcrumb" class="py-5 text-sm text-[#3F5C53]"><ol class="flex flex-wrap items-center gap-2"><li><a href="/" class="transition hover:text-[#1E4A3E]">Home</a></li><li aria-hidden="true">›</li><li aria-current="page" class="text-[#1E4A3E]">Jobs waiting</li></ol></nav>
      <section class="border-b border-[#EADFC6] pb-10 pt-2">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#3F5C53]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>For tradespeople</p>
        <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 max-w-2xl text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-4xl">${total ? `${total} ${total === 1 ? 'homeowner is' : 'homeowners are'} waiting for a checked professional` : 'Jobs waiting for a checked professional'}</h1>
        <p class="mt-4 max-w-2xl text-pretty text-[17px] leading-relaxed text-[#1E4A3E]">Real jobs posted on Hobwell in the last two weeks that no checked professional nearby was free to take. Join free and get your ID and insurance checked, and jobs like these are sent to you straight away.</p>
        <div class="mt-6 flex flex-wrap items-center gap-3">
          <a href="/business" class="inline-flex items-center gap-2 rounded-xl bg-[#1E4A3E] px-4 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#16302A]">Join Hobwell free${icon('arrow-right', 16)}</a>
          <a href="#alerts" class="inline-flex items-center gap-2 rounded-xl border border-[#EADFC6] px-4 py-2.5 text-sm text-[#1E4A3E] transition hover:border-[#E9A23B] hover:bg-[#FBF1DE]">${icon('bell', 16)}Just get job alerts</a>
        </div>
      </section>

      <section aria-labelledby="waiting-title" class="py-10">
        <h2 id="waiting-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]">Where jobs are waiting</h2>
        ${demandTable(demand)}
        <p class="mt-4 max-w-3xl text-sm text-[#3F5C53]">We only ever show the job type and postcode district, never anything about the homeowner. Waiting jobs are offered again every day for two weeks.</p>
      </section>

      <section id="alerts" aria-labelledby="alerts-title" class="scroll-mt-6 border-t border-[#EADFC6] py-10">
        <h2 id="alerts-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]">Not ready to join? Get job alerts</h2>
        <p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#3F5C53]">Tell us your trade and the areas you cover. When a homeowner there posts a job nobody is free for, we’ll email you, so you can decide whether Hobwell is worth joining.</p>
        ${alertForm()}
      </section>`

  return renderPage(
    template,
    {
      title: total ? `${total} jobs waiting for checked tradespeople — Hobwell` : 'Jobs waiting for checked tradespeople — Hobwell',
      description: 'Real jobs posted by homeowners on Hobwell that no checked professional nearby was free to take, by trade and postcode area. Free to join, with a fixed fee only when you’re chosen.',
      url: `${origin}/jobs-waiting`,
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` }, { '@type': 'ListItem', position: 2, name: 'Jobs waiting', item: `${origin}/jobs-waiting` }] }],
    },
    body,
  )
}
