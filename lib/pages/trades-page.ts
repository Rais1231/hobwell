import { shellPage } from '@/lib/pages/shell'

// "For trades" and fees on the new design (draft at /draft/business). Built from chapter 28 (Y-045 to Y-052),
// chapter 21 (the trades side: fair fees up front, charge when value is delivered, explain ranking, show builders what
// homeowners see), chapter 12 (headline), and CMA guidance on fees and rankings. The fees and promises are the ones
// the live /business page already publishes.

const FEES: [string, string, string, string][] = [
  ['Small job', 'A dripping tap, a few shelves, a fence panel', 'Under £300', '£9'],
  ['Standard job', 'A boiler repair, rewiring a room, a garden tidy', '£300 to £1,500', '£25'],
  ['Large job', 'A new boiler, a bathroom refit, a patio', '£1,500 to £5,000', '£49'],
  ['Major job', 'A kitchen, an extension, a new roof', 'Over £5,000', '£95'],
]

export function tradesPage() {
  const rows = FEES.map(([size, eg, total, fee]) => `<tr><th scope="row">${size}<span class="row-note">${eg}</span></th><td>${total}</td><td class="num-cell">${fee}</td></tr>`).join('')
  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <p class="label">For builders and trades</p>
          <h1 id="page-title" class="h1 h1--result">Pay only when a customer chooses you</h1>
          <p class="lead">Join free. Get your ID and insurance checked, quote on local jobs, and pay one fixed fee only when you win the job.</p>
          <div class="result-actions">
            <a class="btn btn-main" href="/sign-up?as=trade">Join free</a>
            <a class="btn btn-secondary" href="/jobs-waiting">Browse jobs waiting</a>
          </div>
          <p class="small on-dark">£0 to join, £0 a month, £0 per lead.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="get-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="get-title" class="h2">What you get</h2>
          <ul class="ticks ticks--done">
            <li><strong>Your ID and insurance checked, free.</strong> Homeowners who check your company see “ID and insurance checked by Hobwell”.</li>
            <li><strong>One link for customers</strong> with your checks, instead of sending certificates around.</li>
            <li><strong>Clear local job briefs</strong> from homeowners, to quote on if they suit you.</li>
            <li><strong>A fair shot:</strong> nobody can pay to be shown first.</li>
          </ul>
        </div>
        <aside class="span-4 card stack gap-3" aria-labelledby="own-title">
          <h2 id="own-title" class="h3">See what homeowners see</h2>
          <p>Check your own company the way customers do, free.</p>
          <a class="link link-block" href="/check">Check my company</a>
        </aside>
      </div>
    </section>

    <section id="fees" class="section section--short tint" aria-labelledby="fees-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="fees-title" class="h2">Fees: a fixed fee only when you win</h2>
          <div class="table-wrap"><table class="data-table">
            <caption class="sr-only">Hobwell match fee by job size</caption>
            <thead><tr><th scope="col">Job size</th><th scope="col">Job total</th><th scope="col" class="num-cell">Fee</th></tr></thead>
            <tbody>${rows}</tbody>
          </table></div>
          <p>You never pay to join, by the month, per lead or to rank higher. If the customer doesn’t choose you, you pay nothing.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="join-title">
      <div class="container grid top">
        <div class="section-head stack gap-2">
          <h2 id="join-title" class="h2">How to join</h2>
        </div>
        <ol class="checks">
          <li class="step stack gap-1"><span class="num" aria-hidden="true">1</span><h3 class="h3">Create a free account</h3><p>Sign up free with your email.</p><a class="link link-block" href="/sign-up?as=trade">Join free</a></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">2</span><h3 class="h3">Get checked</h3><p>Add your company number if you have one, and upload ID and insurance. We check both.</p></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">3</span><h3 class="h3">Quote on local jobs</h3><p>Pick the briefs that suit you. Pay the fee only if the customer chooses you.</p><a class="link link-block" href="/jobs-waiting">Browse jobs waiting</a></li>
        </ol>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="faq-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="faq-title" class="h2">Questions builders ask</h2>
          <div>
          <details class="qa-item"><summary>Do I pay if I don’t win the job?</summary><p>No. You pay the fixed fee only when a customer chooses you.</p></details>
          <details class="qa-item"><summary>I’m a sole trader. Can I join?</summary><p>Yes. Sole traders get their ID and insurance checked the same way.</p></details>
          <details class="qa-item"><summary>Something on my company check is wrong. What can I do?</summary><p>Tell us what’s wrong and we’ll compare it with the Companies House record and correct anything we got wrong. <a class="link" href="/contact">Contact us</a></p></details>
          <details class="qa-item"><summary>Can I pay to appear higher?</summary><p>No. Nobody can pay to be shown first, or to hide anything on their check.</p></details>
          </div>
        </div>
      </div>
    </section>`

  return shellPage({
    title: 'For builders: pay only when a customer chooses you | Hobwell',
    description: 'Join Hobwell free. Get your ID and insurance checked, quote on local jobs, and pay a fixed £9 to £95 only when you win the job. No lead fees.',
    path: '/business',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'For trades' }],
    body,
  })
}
