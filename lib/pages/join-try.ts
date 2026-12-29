import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import { button, field, header, icon, link } from '@/lib/pages/micro-tools'
import { quoteBody } from '@/lib/pages/quote'
import type { QuoteView } from '@/lib/shared-quotes'

// /join/try: a tradesperson builds a quote and sees exactly what their customer would get, before joining. No
// account and no card. Nothing is saved, and the preview is a form response with no address of its own, so it
// can't be sent, shared or downloaded. It's marked as a sample throughout and shows no checks, so it can't pass
// for a Hobwell-checked quote.

const VALID_DAYS = [7, 14, 30, 60] as const
const SIGN_UP = '/sign-up?as=trade&utm_source=hobwell&utm_medium=try&utm_campaign=sample_quote'

export type TryValues = { business: string; trade: string; title: string; details: string; price: number; includesVat: boolean; validDays: number }

export const EXAMPLE: TryValues = {
  business: 'Your Business Ltd',
  trade: 'Plumbing',
  title: 'Replace kitchen mixer tap',
  details: 'Supply and fit a new single-lever mixer tap (Bristan Artisan, chrome). Isolate the supply, remove the old tap, fit the new one with new flexible hoses and check for leaks.\n\nIncludes parts, labour and taking the old tap away. Payment due on completion, by bank transfer.',
  price: 185,
  includesVat: true,
  validDays: 30,
}

const clean = (value: FormDataEntryValue | null, max: number) => (typeof value === 'string' ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max) : '')

/** The form's values, each limited the same way a real quote is (lib/shared-quotes.ts), or the example where missing. */
export function readValues(form: FormData): TryValues {
  const price = Number(clean(form.get('price'), 12).replace(/[£,\s]/g, ''))
  const validDays = Number(form.get('validDays'))
  const title = clean(form.get('title'), 120)
  return {
    business: clean(form.get('business'), 80) || EXAMPLE.business,
    trade: clean(form.get('trade'), 40) || EXAMPLE.trade,
    title: title.length >= 3 ? title : EXAMPLE.title,
    details: clean(form.get('details'), 2000),
    price: Number.isFinite(price) && price >= 1 && price <= 100_000 ? Math.round(price * 100) / 100 : EXAMPLE.price,
    includesVat: form.get('includesVat') === 'on',
    validDays: (VALID_DAYS as readonly number[]).includes(validDays) ? validDays : EXAMPLE.validDays,
  }
}

function sampleQuote(v: TryValues): QuoteView {
  const today = new Date()
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return {
    id: 'sample',
    title: v.title,
    details: v.details,
    pricePence: Math.round(v.price * 100),
    includesVat: v.includesVat,
    validUntil: iso(new Date(today.getTime() + v.validDays * 86_400_000)),
    createdAt: iso(today),
    status: 'sent',
    share: null,
    business: { name: v.business, trade: v.trade, companyNumber: null, companyBlocked: false, credentials: [], recordId: null },
  }
}

function form(v: TryValues) {
  const label = 'block text-sm text-[#465245]'
  const days = VALID_DAYS.map(d => `<option value="${d}"${d === v.validDays ? ' selected' : ''}>${d} days</option>`).join('')
  return `
        <form method="post" action="/join/try#preview" class="grid gap-4 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:grid-cols-2 sm:p-6">
          <label class="${label}">Your business name<input name="business" required maxlength="80" value="${escapeHtml(v.business)}" autocomplete="organization" class="${field}"></label>
          <label class="${label}">Your trade<input name="trade" required maxlength="40" value="${escapeHtml(v.trade)}" class="${field}"></label>
          <label class="${label} sm:col-span-2">The job<input name="title" required minlength="3" maxlength="120" value="${escapeHtml(v.title)}" class="${field}"></label>
          <label class="${label} sm:col-span-2">What’s included, how payment works<textarea name="details" rows="5" maxlength="2000" class="${field} resize-y leading-relaxed">${escapeHtml(v.details)}</textarea></label>
          <label class="${label}">Price (£)<input name="price" required inputmode="decimal" maxlength="12" value="${escapeHtml(String(v.price))}" class="${field} tabular-nums"></label>
          <label class="${label}">Valid for<select name="validDays" class="${field}">${days}</select></label>
          <label class="flex items-center gap-3 text-sm text-[#263E34] sm:col-span-2"><input type="checkbox" name="includesVat"${v.includesVat ? ' checked' : ''} class="h-4 w-4 accent-[#244B3D]">The price includes VAT (if you charge it)</label>
          <div class="flex flex-wrap items-center gap-4 sm:col-span-2">
            <button type="submit" class="${button}">${icon('eye', 16)}Show my quote</button>
            <p class="text-sm text-[#465245]">Nothing is saved or sent.</p>
          </div>
        </form>`
}

export function tryBody(v: TryValues, origin: string) {
  return `
      <div class="flex flex-col gap-8 py-10">
        ${header('Try Hobwell first · no account, no card', 'See the quote your customer gets.', 'Type in a real job and price. Underneath is exactly what your customer would see from a Hobwell quote link. If your wording covers Hobwell’s clear quote checklist, the quote gets a badge saying so. Nothing is saved, and nothing is sent to anyone.')}
        ${form(v)}
        <section id="preview" aria-labelledby="preview-title" class="scroll-mt-6">
          <div class="flex flex-col gap-1 rounded-t-2xl bg-[#244B3D] px-5 py-3 text-[#EEF1DF] sm:flex-row sm:items-center sm:justify-between">
            <h2 id="preview-title" class="flex items-center gap-2 text-sm">${icon('eye', 16)}Sample: what your customer sees</h2>
            <p class="text-xs">Not sent, not saved, and nothing has been checked yet.</p>
          </div>
          <div class="rounded-b-2xl border border-t-0 border-[#DDE2D5] bg-[#FAF9F6] px-5 sm:px-8">${quoteBody(sampleQuote(v), { kind: 'sample' }, origin)}</div>
        </section>
        <section aria-labelledby="try-next" class="flex flex-col gap-4 rounded-2xl bg-[#F0F3E9] p-5 sm:p-6">
          <h2 id="try-next" class="text-lg font-normal tracking-tight">Send it for real</h2>
          <p class="max-w-2xl text-[15px] leading-relaxed text-[#263E34]">Join free, with no card and no monthly fee. Once Hobwell has checked your photo ID and insurance, you can send quotes like this to any customer, with your checks shown. Jobs you bring yourself carry no fee.</p>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="${SIGN_UP}" class="${button}">Join free${icon('arrow-right', 16)}</a>
            <a href="/join" class="${link} text-sm">How Hobwell works for trades</a>
          </div>
        </section>
      </div>`
}
