import 'server-only'
import { depositFacts } from '@/lib/bank-check'
import type { OpenTrade } from '@/lib/open-standard'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { bankCheckSection, recordUrl } from '@/lib/pages/record'

// The deposit link (/pay/<record>): the page a checked business sends when it asks a customer for a deposit, next to
// its bank details. One screen with the three things a nervous homeowner wants before transferring money: is the
// company real and active, are their ID and insurance checked, and are these bank details really theirs. Hobwell
// never holds or moves the money; it only checks. Every fact comes from Hobwell's checks, never from the business.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const date = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }) : null

type Tone = 'good' | 'warn' | 'plain'
const row = (tone: Tone, title: string, detail: string, link = '') => {
  const mark = tone === 'good' ? icon('circle-check', 18, 'mt-0.5 text-[#244B3D]') : tone === 'warn' ? icon('circle-alert', 18, 'mt-0.5 text-[#7A2E22]') : icon('circle-dashed', 18, 'mt-0.5 text-[#929E73]')
  return `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3 py-4">${mark}<span><span class="block text-[16px] text-[#263E34]">${title}</span><span class="mt-1 block text-[15px] leading-relaxed text-[#465245]">${detail}</span>${link}</span></li>`
}

const CHECKLIST = [
  ['A written quote first', 'It should say exactly what’s included, the price, VAT, when the work starts, and what happens if something changes.'],
  ['A fair deposit', 'Often 10 to 25%, or the cost of materials ordered for you. Be wary of half or more up front, or pressure to pay today.'],
  ['Paid by bank transfer or card, to the business', 'Never cash, and never into a different person’s account from the one on the quote.'],
  ['If the bank details change, stop', 'Call them on a number you already trust, not one from the email or message, before paying anything.'],
  ['Your right to cancel', 'If you agreed the work at your home, you usually have 14 days to change your mind. Work can start sooner if you ask in writing.'],
]

export async function payPage(trade: OpenTrade | null, origin: string, id: string) {
  const template = await loadTemplate('record')
  const url = `${origin}/pay/${id}`
  if (!trade) {
    return renderPage(
      template,
      { title: 'Deposit check not available — Hobwell', description: 'This business isn’t checked on Hobwell right now.', url, noindex: true },
      `
      <section class="mx-auto max-w-xl py-24 text-center">
        <p class="text-xs uppercase tracking-widest text-[#465245]">Before you pay a deposit</p>
        <h1 class="mt-4 text-2xl font-normal tracking-tight">This business isn’t checked on Hobwell right now</h1>
        <p class="mt-3 text-[15px] leading-relaxed text-[#465245]">Its checks may need renewing, or it may have left. Don’t rely on this link: check the company yourself and call them on a number you already trust before paying.</p>
        <a href="/check" class="mt-6 inline-flex items-center gap-2 rounded-full bg-[#244B3D] px-5 py-2.5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30]">Check a company</a>
      </section>`,
    )
  }
  const facts = await depositFacts(trade.id).catch(() => null)
  const name = escapeHtml(trade.businessName)
  const link = (href: string, text: string) => `<a href="${href}" class="mt-2 inline-block text-sm text-[#244B3D] underline decoration-[#929E73] underline-offset-4">${text}</a>`

  const company = trade.companyNumber
    ? facts?.companyBlocked
      ? row('warn', `Company ${escapeHtml(trade.companyNumber)} isn’t active on the register`, `Companies House shows it as ${escapeHtml(facts.companyStatus ?? 'not active')}. Don’t pay a deposit until this is explained.`, link(`/check/${encodeURIComponent(trade.companyNumber)}`, 'See the company check'))
      : row('good', `A limited company, ${facts?.companyStatus ? escapeHtml(facts.companyStatus) : 'registered'} at Companies House`, `Company ${escapeHtml(trade.companyNumber)}, checked against the official register.`, link(`/check/${encodeURIComponent(trade.companyNumber)}`, 'See its filing record and any warning signs'))
    : row('plain', 'A sole trader or partnership, not a limited company', 'That’s normal for many trades, so there’s no Companies House record to check. Hobwell has checked who they are instead.')

  const credentials = trade.credentials.length
    ? trade.credentials
        .map(c => {
          const checked = date(c.checkedOn)
          const until = date(c.expiresOn)
          return row('good', escapeHtml(c.label), [c.scheme ? escapeHtml(c.scheme) : null, checked ? `Checked by Hobwell ${checked}` : 'Checked by Hobwell', until ? `valid until ${until}` : null].filter(Boolean).join(' · '))
        })
        .join('')
    : ''

  const bank = facts?.bankVerified
    ? row(
        facts.inBusinessName === false ? 'plain' : 'good',
        facts.inBusinessName === false ? 'Bank account checked by Hobwell, in a different name' : `Bank account checked by Hobwell, in ${name}’s name`,
        facts.inBusinessName === false
          ? 'Staff checked it belongs to this business, but the name on the account isn’t the business name (often the owner’s own name). Check the details below match before you pay.'
          : 'Staff checked it against a bank letter or statement. Type in the details from your quote below to make sure they’re the same account.',
      )
    : row('plain', 'Bank details not checked by Hobwell yet', `${name} hasn’t added checked bank details yet. Before you pay, call them on a number you already trust to confirm the account.`)

  const body = `
      <section class="pb-8 pt-8">
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#465245]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Before you pay a deposit</p>
        <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">Paying a deposit to ${name}?</h1>
        <p class="mt-4 max-w-2xl text-pretty text-[16px] leading-relaxed text-[#465245]">Here’s what Hobwell has checked, from the official records. Hobwell never holds your money: you pay ${name} directly, and this page helps you be sure it’s really them.</p>
      </section>

      <section aria-labelledby="pay-checks-title" class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] px-5 py-2 sm:px-7">
        <h2 id="pay-checks-title" class="sr-only">What Hobwell has checked</h2>
        <ul class="divide-y divide-[#DDE2D5]">${company}${credentials}${bank}</ul>
      </section>

      ${bankCheckSection(trade)}

      <section aria-labelledby="pay-list-title" class="mt-8 rounded-2xl bg-[#F0F3E9] p-5 sm:p-7">
        <h2 id="pay-list-title" class="text-lg font-normal tracking-tight">Before any deposit, make sure you have</h2>
        <ul class="mt-3 flex flex-col gap-3">${CHECKLIST.map(([t, d]) => `<li class="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${t}</span><span class="block text-sm leading-relaxed text-[#465245]">${d}</span></span></li>`).join('')}</ul>
      </section>

      <p class="mt-8 flex flex-wrap gap-x-6 gap-y-2 pb-6 text-[15px]">
        <a href="${recordUrl(origin, trade.id)}" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">See ${name}’s full Hobwell record</a>
        <a href="/quote-check" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Check the price is fair</a>
      </p>`

  return renderPage(
    template,
    {
      title: `Paying a deposit to ${trade.businessName}? What Hobwell has checked`,
      description: `${trade.businessName}: company, ID and insurance checked by Hobwell, and a check that the bank details on your quote are really theirs before you pay.`,
      url,
      noindex: true,
    },
    body,
  )
}
