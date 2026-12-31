import { foundingStatus, FOUNDING_FREE_JOBS, FOUNDING_PLACES } from '@/lib/founding'
import { liveMode, MATCH_FEE_BANDS } from '@/lib/match-fees'
import { shellPage } from '@/lib/pages/shell'

// For trades, built from scratch (runs/2026-12-31-trades-rebuild.md). Questions trades really search (Google UK,
// 31 Dec 2026): "how to get more work as a plumber", "how do builders find work", "is Checkatrade worth it for
// tradesmen", "MyBuilder cost per month", "how does MyBuilder make money". Structure from chapter 28 (Y-045 to Y-052);
// every fact read from the code that runs it (lib/match-fees.ts, lib/matching.ts, lib/founding.ts,
// lib/credentials.ts). Nothing carried over from the old /business page.

const pounds = (pence: number) => '£' + pence / 100

export async function tradesPage() {
  const founding = await foundingStatus(null, liveMode()).catch(() => null)
  const bands = Object.values(MATCH_FEE_BANDS)
  const feeRows = bands
    .map((b, i) => {
      const from = i === 0 ? null : bands[i - 1].upToPounds
      const range = Number.isFinite(b.upToPounds)
        ? from ? `£${from.toLocaleString('en-GB')} to £${b.upToPounds.toLocaleString('en-GB')}` : `Under £${b.upToPounds.toLocaleString('en-GB')}`
        : `£${from!.toLocaleString('en-GB')} or more`
      return `<tr><th scope="row">${range}</th><td class="num-cell">${pounds(b.pence)}</td></tr>`
    })
    .join('')
  const offer =
    founding && founding.placesLeft > 0
      ? `<p class="offer"><strong>First ${FOUNDING_PLACES} businesses: no fee on your first ${FOUNDING_FREE_JOBS} jobs.</strong> ${founding.placesLeft} of ${FOUNDING_PLACES} places left.</p>`
      : ''

  const body = `
    <section class="section section--short dark" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h1 id="page-title" class="h1 h1--result">Get local jobs. Pay only when you’re chosen.</h1>
          <p class="lead">No membership, and no paying for leads that go nowhere. Homeowners who check you first see you’re checked.</p>
          ${offer}
          <div class="result-actions"><a class="btn btn-main" href="/sign-up?as=trade">Join Hobwell</a></div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="fee-title">
      <div class="container grid top">
        <div class="span-8 stack gap-3">
          <h2 id="fee-title" class="h2">What it costs</h2>
          <p>One fee, only when a homeowner chooses your quote. It’s set by your quote’s total:</p>
          <div class="table-wrap"><table class="data-table">
            <caption class="sr-only">Hobwell’s fee by quote total</caption>
            <thead><tr><th scope="col">Your quote</th><th scope="col" class="num-cell">Fee</th></tr></thead>
            <tbody>${feeRows}</tbody>
          </table></div>
          <p>For example, a £1,200 bathroom repair costs you £25. If the homeowner doesn’t get in touch within 7 days, tell us and we refund the fee in full.</p>
        </div>
        <aside class="span-4 card stack gap-2" aria-labelledby="never-title">
          <h3 id="never-title" class="h3">You never pay for</h3>
          <ul class="ticks ticks--done">
            <li>Joining, or a monthly membership</li>
            <li>Seeing jobs, or sending quotes</li>
            <li>Jobs a homeowner doesn’t choose you for</li>
            <li>Repeat work from customers you’ve already won</li>
          </ul>
        </aside>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="how-title">
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="how-title" class="h2">How jobs reach you</h2>
          <ul class="ticks ticks--done">
            <li>Each job goes to up to 3 checked trades that cover the area and the work.</li>
            <li>The least busy go first, so work is shared fairly. Nobody can pay to be first.</li>
            <li>You see the job and the postcode area. The homeowner’s details come once they choose you.</li>
            <li>If a homeowner asks for you by name, you get the job to yourself for 2 days.</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="join-title">
      <div class="container stack gap-3">
        <h2 id="join-title" class="h2">Joining takes 3 steps</h2>
        <ol class="checks">
          <li class="step stack gap-1"><span class="num" aria-hidden="true">1</span><h3 class="h3">Tell us your work</h3><p>Your trades, the areas you cover and a phone number.</p></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">2</span><h3 class="h3">Show ID and insurance</h3><p>A person at Hobwell checks both before any job reaches you.</p></li>
          <li class="step stack gap-1"><span class="num" aria-hidden="true">3</span><h3 class="h3">Add a card</h3><p>Nothing is charged until a homeowner chooses you.</p></li>
        </ol>
        <div class="route-after"><a class="btn btn-main" href="/sign-up?as=trade">Join Hobwell</a></div>
      </div>
    </section>

    <section class="section section--short tint" aria-labelledby="faq-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="faq-title" class="h2">Questions trades ask</h2>
          <details class="qa-item"><summary>How is this different from paying for leads?</summary><p>Many sites charge a membership, or a fee for each lead or shortlist, whether you win the job or not. Hobwell charges only when the homeowner chooses your quote.</p></details>
          <details class="qa-item"><summary>Is there a monthly cost?</summary><p>No. There’s no membership. You only pay the fee in the table above, per job you win.</p></details>
          <details class="qa-item"><summary>Do I need to be a limited company?</summary><p>No. Sole traders can join with ID and insurance. If you are a company, homeowners can also check your official record.</p></details>
          <details class="qa-item"><summary>What do homeowners see about me?</summary><p>That Hobwell has checked your ID and insurance, and, if you’re a company, what Companies House shows.</p></details>
        </div>
      </div>
    </section>`

  return shellPage({
    title: 'Get local jobs, pay only when chosen | Hobwell for trades',
    description: `No membership and no paying for leads. Hobwell charges one fee, from ${pounds(bands[0].pence)} to ${pounds(bands[bands.length - 1].pence)}, only when a homeowner chooses your quote.`,
    path: '/business',
    noindex: true,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'For trades' }],
    body,
  })
}
