import 'server-only'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { escapeHtml } from '@/lib/page-template'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /join: the pitch for tradespeople, to share by link, and /join/flyer: the same as a printable A4 sheet.
// Fees come from MATCH_FEE_BANDS, so both stay right if prices change.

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

export function joinBody(qr: string) {
  const steps = STEPS.map(([t, d], i) => `<li class="flex flex-col gap-2 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5"><span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E4A3E] text-sm text-[#FFFFFF]">${i + 1}</span><span class="text-[15px] text-[#1E4A3E]">${escapeHtml(t)}</span><span class="text-sm leading-relaxed text-[#5C6B65]">${escapeHtml(d)}</span></li>`).join('')
  const fees = FEES.map(([label, pence]) => `<tr class="border-t border-[#EADFC6] first:border-t-0"><td class="px-4 py-2.5 text-[15px]">${label}</td><td class="px-4 py-2.5 text-right text-[15px] tabular-nums text-[#1E4A3E]">${pounds(pence)}</td></tr>`).join('')
  const nots = NOTS.map(n => `<li class="flex items-start gap-3 text-[15px] leading-relaxed">${icon('x', 16, 'mt-1 text-[#2E6A56]')}<span>${escapeHtml(n)}</span></li>`).join('')
  const tools = TOOLS.map(([t, d, href]) => `<li><a href="${href}" class="flex h-full flex-col gap-1 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 transition hover:border-[#E9A23B]"><span class="text-[15px] text-[#1E4A3E]">${escapeHtml(t)}</span><span class="text-sm leading-relaxed text-[#5C6B65]">${escapeHtml(d)}</span></a></li>`).join('')
  return `
      <div class="flex flex-col gap-10 py-10">
        ${header('For tradespeople in and around High Wycombe', 'Win local work on your record, not your ad spend.', 'Homeowners send Hobwell a clear brief. Only businesses whose ID and insurance we’ve checked can quote. You pay nothing to join, nothing per lead, and nothing at all unless a customer picks you.')}
        <div class="flex flex-wrap gap-3">
          <a href="${SIGN_UP}" class="${button}">Join free${icon('arrow-right', 16)}</a>
          <a href="/join/flyer" class="${quiet}">${icon('printer', 16)}Printable flyer</a>
        </div>

        <section aria-labelledby="join-how" class="flex flex-col gap-4">
          <h2 id="join-how" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">How it works</h2>
          <ol class="grid gap-3 sm:grid-cols-3">${steps}</ol>
        </section>

        <div class="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="join-fees" class="flex flex-col gap-4">
            <h2 id="join-fees" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">The only fee</h2>
            <div class="overflow-hidden rounded-2xl border border-[#EADFC6] bg-[#FFFFFF]">
              <table class="w-full"><caption class="sr-only">Match fee by job size</caption><tbody>${fees}</tbody></table>
              <p class="border-t border-[#EADFC6] bg-[#FBF1DE] px-4 py-3 text-sm text-[#1E4A3E]">Charged once, when the customer picks you. You keep the whole job price.</p>
            </div>
          </section>
          <section aria-labelledby="join-nots" class="flex flex-col gap-4">
            <h2 id="join-nots" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">What you won’t get</h2>
            <ul class="flex flex-col gap-2.5">${nots}</ul>
          </section>
        </div>

        <section aria-labelledby="join-tools" class="flex flex-col gap-4">
          <h2 id="join-tools" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Free tools, for your own customers too</h2>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${tools}</ul>
        </section>

        <section aria-labelledby="join-cta" class="flex flex-col items-start gap-5 rounded-2xl bg-[#1E4A3E] p-6 text-[#FBF1DE] sm:flex-row sm:items-center sm:p-8">
          <div class="h-28 w-28 shrink-0 rounded-xl bg-[#FFFFFF] p-2" aria-hidden="true">${qr}</div>
          <div class="flex flex-col gap-3">
            <h2 id="join-cta" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-2xl font-bold tracking-[-0.01em] text-[#FFFFFF]">Join free today</h2>
            <p class="text-[15px] leading-relaxed">Have your photo ID and insurance certificate to hand. Questions? <a href="mailto:hello@hobwell.co.uk" class="underline underline-offset-4">hello@hobwell.co.uk</a></p>
            <a href="${SIGN_UP}" class="inline-flex w-fit items-center gap-2 rounded-full bg-[#FFFFFF] px-5 py-3 text-sm text-[#1E4A3E] transition hover:bg-[#FBF1DE]">Join Hobwell${icon('arrow-right', 16)}</a>
          </div>
        </section>
        <p class="text-sm text-[#5C6B65]">Sharing this with someone? Send them <a href="/join" class="${link}">hobwell.co.uk/join</a>, or print the <a href="/join/flyer" class="${link}">A4 flyer</a>.</p>
      </div>`
}

/** The printable A4 flyer: standalone, so it prints the same in every browser. */
export function flyerHtml(qr: string, origin: string) {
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
<link rel="stylesheet" href="/hobwell/vendor/fonts.css">
<style>
  :root { --green: #1E4A3E; --green-deep: #16302A; --sage: #E9A23B; --wash: #FBF1DE; --paper: #FFF9EE; --ink: #1E4A3E; --muted: #5C6B65; --line: #EADFC6; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #E9ECE3; color: var(--ink); font-family: 'DM Sans', sans-serif; font-size: 14px; line-height: 1.5; padding: 24px 12px; }
  .sheet { background: var(--paper); max-width: 210mm; margin: 0 auto; box-shadow: 0 6px 30px rgba(38, 62, 52, 0.12); display: flex; flex-direction: column; }
  h1, h2, h3, .brand, .step b { font-family: 'Manrope', sans-serif; font-weight: 600; letter-spacing: -0.01em; }
  .top { background: var(--green-deep); color: #FBF1DE; padding: 22px 30px 20px; display: flex; flex-direction: column; gap: 11px; }
  .brand { font-size: 20px; color: #fff; } .brand span { color: var(--sage); }
  .eyebrow { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #C9D1B4; }
  h1 { font-size: 30px; line-height: 1.12; color: #fff; text-wrap: balance; }
  .lede { font-size: 15px; max-width: 46ch; color: #E2E7D6; }
  .body { padding: 18px 30px 6px; display: flex; flex-direction: column; gap: 16px; }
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
  .cta { margin: 6px 30px 18px; padding: 16px 18px; border-radius: 14px; background: var(--wash); display: flex; gap: 18px; align-items: center; }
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
      <div><h3>Join free today</h3><p>Have your photo ID and insurance certificate to hand.</p><p class="url">hobwell.co.uk/join</p></div>
    </section>
    <footer class="foot"><span>Questions? hello@hobwell.co.uk</span><span>Hobwell · Checked local tradespeople · hobwell.co.uk</span></footer>
  </main>
  <script>document.getElementById('print').addEventListener('click', () => print());</script>
</body>
</html>`
}
