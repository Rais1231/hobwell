// "Before you pay": the free checks as one journey. Each tool shows the same strip with its own step marked,
// and ends its result with the next step. public/hobwell/check.html carries a static copy of the strip (step 3),
// so keep the two in step.
export const JOURNEY = [
  { href: '/tools/quote-analyser', title: 'Check the quote', line: 'What’s missing or risky' },
  { href: '/quote-check', title: 'Check the price', line: 'Against typical UK prices' },
  { href: '/check', title: 'Check the company', line: 'On the official register' },
  // Not a tool: ticked only when the company has a Hobwell record (listed only once its ID and insurance are checked).
  { href: '/how-we-check', title: 'Check ID and insurance', line: 'Checked by Hobwell' },
] as const

export function checkJourney(current: 1 | 2 | 3) {
  const steps = JOURNEY.map((s, i) => {
    const n = i + 1
    const on = n === current
    return `<li data-journey-step="${n}"><a href="${s.href}"${on ? ' aria-current="step"' : ''} class="flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${on ? 'bg-[#F0F3E9]' : 'hover:bg-[#FAF9F6]'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#929E73]"><span aria-hidden="true" data-journey-mark class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] tabular-nums ${on ? 'bg-[#244B3D] text-[#FFFFFF]' : 'border border-[#DDE2D5] text-[#465245]'}">${n}</span><span class="min-w-0"><span data-journey-title class="block text-sm ${on ? 'text-[#263E34]' : 'text-[#244B3D]'}">${s.title}<span data-journey-state class="sr-only"></span>${on ? '<span class="sr-only"> (this page)</span>' : ''}</span><span class="block text-xs text-[#465245]">${s.line}</span></span></a></li>`
  }).join('')
  // public/hobwell/journey.js ticks off finished checks and fills the status line; it stays hidden until one is done.
  return `<nav aria-label="Before you pay: four checks" data-journey class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-2">
          <p class="px-3 pb-1 pt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#465245]">Before you pay · four checks</p>
          <ol class="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">${steps}</ol>
          <p data-journey-status role="status" hidden class="mx-1 mb-1 mt-1 rounded-xl bg-[#F0F3E9] px-3 py-2.5 text-sm leading-relaxed text-[#263E34]"></p>
        </nav>
        <script src="/hobwell/journey.js?v=cc36fcdc" defer></script>`
}

// The "Next" card at the end of a result: one clear step on, in the journey's colours.
export function nextStep(o: { step: 2 | 3; title: string; text: string; body: string; textId?: string }) {
  return `<div class="flex flex-col gap-3 rounded-2xl bg-[#244B3D] p-5 text-[#EEF1DF] sm:p-6">
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C9D2B8]">Next · step ${o.step} of 4</p>
            <h3 class="text-xl font-normal tracking-tight text-[#FFFFFF]">${o.title}</h3>
            <p${o.textId ? ` id="${o.textId}"` : ''} class="max-w-2xl text-[15px] leading-relaxed">${o.text}</p>
            ${o.body}
          </div>`
}
