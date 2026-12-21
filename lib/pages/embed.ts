import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import type { QuoteCheck, QuoteJob } from '@/lib/quote-check'

// /embed/quote-check: the "Is this quote fair?" widget partner sites put in an <iframe>. Same jobs, prices and
// verdicts as /quote-check (lib/quote-check.ts), worked out on the server so it needs no JavaScript. Nothing is
// stored. It's noindex, so copies on partner sites never compete with Hobwell's own pages, and its links open
// Hobwell in a new tab. Framing is allowed for /embed/ only (next.config.mjs).

const TONE: Record<QuoteCheck['tone'], string> = { fair: '#1E4A3E', good: '#1E4A3E', high: '#7B2D22', low: '#5C4A2E' }

export function embedQuoteCheck(origin: string, jobs: QuoteJob[], result: QuoteCheck | null, chosen: { job: string; price: string }) {
  const options = jobs.map(j => `<option value="${escapeHtml(j.slug)}"${j.slug === chosen.job ? ' selected' : ''}>${escapeHtml(j.name)}</option>`).join('')
  const full = result ? `${origin}/quote-check?job=${encodeURIComponent(result.job.slug)}&price=${result.price}` : `${origin}/quote-check`
  const verdict = result
    ? `<div role="status" class="flex flex-col gap-1 rounded-xl bg-[#FBF1DE] px-4 py-3">
        <p class="text-base" style="color:${TONE[result.tone]}">${escapeHtml(result.headline)}</p>
        <p class="text-sm leading-relaxed text-[#5C6B65]">${escapeHtml(result.detail)} Typical UK range: £${result.low.toLocaleString('en-GB')} to £${result.high.toLocaleString('en-GB')}.</p>
        <a href="${escapeHtml(full)}" target="_blank" rel="noopener" class="mt-1 text-sm text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">See the full check and questions to ask</a>
      </div>`
    : chosen.price
      ? '<p role="status" class="text-sm text-[#7B2D22]">Choose a job and enter a price between £1 and £100,000.</p>'
      : ''
  return `<!DOCTYPE html>
<html lang="en-GB" class="bg-[#FFFFFF]">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>Is this quote fair? Free UK price check by Hobwell</title>
<link rel="stylesheet" href="/hobwell/vendor/fonts.css">
<link rel="stylesheet" href="/hobwell/vendor/hobwell.css">
<base target="_blank">
</head>
<body class="m-0 bg-[#FFFFFF] font-['DM_Sans'] text-[#1E4A3E] antialiased">
  <main class="flex flex-col gap-3 p-4">
    <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Is this quote fair?</h1>
    <form method="get" action="/embed/quote-check" target="_self" class="flex flex-col gap-2">
      <label class="flex flex-col gap-1 text-sm text-[#5C6B65]">The job
        <select name="job" class="w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3 py-2.5 text-[15px] text-[#1E4A3E]">${options}</select>
      </label>
      <label class="flex flex-col gap-1 text-sm text-[#5C6B65]">The price you were quoted (£)
        <input name="price" type="number" inputmode="decimal" min="1" max="100000" step="1" required value="${escapeHtml(chosen.price)}" class="w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3 py-2.5 text-[15px] text-[#1E4A3E]">
      </label>
      <button type="submit" class="mt-1 rounded-full bg-[#1E4A3E] px-5 py-2.5 text-sm text-[#FFFFFF]">Check the price</button>
    </form>
    ${verdict}
    <p class="text-xs text-[#5C6B65]">Typical UK prices from published price guides. Free from <a href="${escapeHtml(origin)}/?ref=widget" target="_blank" rel="noopener" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">Hobwell</a>, the UK’s free way to find checked local trades.</p>
  </main>
</body>
</html>`
}
