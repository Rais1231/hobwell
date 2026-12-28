import 'server-only'
import { niceName, type PublicReport } from '@/lib/check/public-report'

// Two additions to /check pages, from the register and Hobwell's own records only:
//   - a short FAQ answering what people search before hiring ("Is it still trading?", "How long has it traded?",
//     "Are its accounts up to date?"), shown on the page and as FAQPage data, on indexed pages only;
//   - "N people checked this company on Hobwell in the last 30 days", when at least MIN_SHOWN did, with a way for
//     the company itself to get checked. The count is of different visitors (a monthly one-way hash, never an IP).

export const MIN_SHOWN = 3

const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function tradingFor(iso: string | null) {
  if (!iso) return null
  const months = Math.floor((Date.now() - Date.parse(`${iso.slice(0, 10)}T00:00:00Z`)) / (30.44 * 86_400_000))
  if (months < 12) return `${Math.max(months, 0)} month${months === 1 ? '' : 's'}`
  const years = Math.floor(months / 12)
  return `${years} year${years === 1 ? '' : 's'}`
}

export function companyFaq(r: PublicReport) {
  const name = niceName(r.name)
  const today = new Date().toISOString().slice(0, 10)
  const out: { question: string; answer: string }[] = []
  out.push({
    question: `Is ${name} still trading?`,
    answer: r.trading
      ? `Yes. Companies House lists ${name} (company ${r.number}) as ${r.status.toLowerCase()}, with no insolvency or strike-off action showing.`
      : `Companies House lists ${name} (company ${r.number}) as ${r.status.toLowerCase()}. Don’t pay a deposit before checking the latest entry on the register.`,
  })
  const age = tradingFor(r.sheet.incorporated)
  if (age && r.sheet.incorporated) out.push({ question: `How long has ${name} been trading?`, answer: `It was incorporated on ${day(r.sheet.incorporated)}, so it has been a limited company for ${age}.` })
  if (r.trading && r.sheet.nextAccountsDue) {
    const overdue = r.sheet.nextAccountsDue < today
    out.push({
      question: `Are ${name}’s accounts up to date?`,
      answer: overdue ? `No: its accounts were due on ${day(r.sheet.nextAccountsDue)} and the register shows them as overdue. Ask about it before paying a deposit.` : `Yes. Its next accounts are due by ${day(r.sheet.nextAccountsDue)}, and none are overdue.`,
    })
  }
  out.push({
    question: `Has Hobwell checked ${name}?`,
    answer: r.hobwellRecord
      ? `Yes. ${name} is on Hobwell, and Hobwell has checked its owner’s ID and public liability insurance, plus any trade registrations its work needs.`
      : `Not yet. This page shows its Companies House record. Hobwell hasn’t checked its ID or insurance, so ask to see proof of insurance before work starts.`,
  })
  return out
}

const esc = (value: string) => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)

export function companyExtrasHtml(r: PublicReport, opts: { indexed: boolean; lookups: number }) {
  const name = esc(niceName(r.name))
  const parts: string[] = []
  if (r.trading && opts.lookups >= MIN_SHOWN) {
    const claim = r.hobwellRecord
      ? ''
      : `<p class="mt-2 text-sm leading-relaxed text-[#4E5B4C]">Is this your company? Add your ID and insurance, free, so the people checking you see you’re checked. <a href="/join?co=${encodeURIComponent(r.number)}&amp;utm_source=check-page&amp;utm_medium=demand" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Get checked</a></p>`
    parts.push(`<section aria-label="How often this company is checked" class="mt-6 rounded-2xl border border-[#DDE2D5] bg-[#F0F3E9] p-5"><p class="text-[15px] text-[#263E34]"><span class="font-medium">${opts.lookups} people</span> checked ${name} on Hobwell in the last 30 days.</p>${claim}</section>`)
  }
  if (opts.indexed) {
    const items = companyFaq(r)
      .map(f => `<details class="border-t border-[#DDE2D5] py-3"><summary class="cursor-pointer text-[15px] text-[#263E34]">${esc(f.question)}</summary><p class="mt-2 text-sm leading-relaxed text-[#4E5B4C]">${esc(f.answer)}</p></details>`)
      .join('')
    parts.push(`<section aria-labelledby="company-faq-title" class="mt-6 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5"><h2 id="company-faq-title" class="text-lg font-normal tracking-tight">Questions about ${name}</h2><div class="mt-2">${items}</div></section>`)
  }
  return parts.length ? `<div id="company-extras">${parts.join('')}</div>` : ''
}
