import 'server-only'
import { totals, type InvoiceView } from '@/lib/invoices'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'

// /i/<id>: an invoice a business sent for a quote the customer accepted. Once marked paid it reads as a receipt, and
// it stays as the customer's record for warranty claims. Private (never indexed or cached), printable, and like the
// quote page it never invites the customer to get other quotes.

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const lines = (value: string) => escapeHtml(value).replace(/\n/g, '<br>')
const quiet = 'inline-flex w-fit items-center gap-2 rounded-full border border-[#DDE2D5] px-5 py-3 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]'

function banner(inv: InvoiceView, due: number) {
  if (inv.status === 'paid')
    return `<p class="flex items-start gap-2 rounded-xl bg-[#244B3D] p-4 text-[15px] leading-relaxed text-[#FFFFFF]">${icon('circle-check', 18, 'mt-0.5')}<span>Paid in full${inv.paidOn ? ` on ${escapeHtml(longDate(inv.paidOn))}` : ''}${inv.paidMethod ? ` by ${escapeHtml(inv.paidMethod.toLowerCase())}` : ''}. This page is your receipt.</span></p>`
  if (inv.status === 'void')
    return `<p class="flex items-start gap-2 rounded-xl bg-[#FAF0DF] p-4 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('circle-x', 18, 'mt-0.5')}<span>${escapeHtml(inv.businessName)} cancelled this invoice. Nothing is owed on it.</span></p>`
  const today = new Date().toISOString().slice(0, 10)
  const when = inv.dueOn <= inv.issuedOn ? 'due now' : inv.dueOn < today ? `was due on ${longDate(inv.dueOn)}` : `due by ${longDate(inv.dueOn)}`
  return `<p class="flex items-start gap-2 rounded-xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#263E34]">${icon('clock', 18, 'mt-0.5 text-[#244B3D]')}<span>${pounds(due)} to pay, ${escapeHtml(when)}. Pay ${escapeHtml(inv.businessName)} directly, as shown below.</span></p>`
}

export async function invoicePage(inv: InvoiceView, origin: string) {
  const template = await loadTemplate('town')
  const t = totals(inv)
  const row = (label: string, value: string, strong = false) =>
    `<div class="flex items-baseline justify-between gap-4 py-2 ${strong ? 'text-[#263E34]' : 'text-[#5E6A5B]'}"><dt>${label}</dt><dd class="tabular-nums ${strong ? 'text-lg' : ''}">${value}</dd></div>`
  const money = [
    t.vat ? row('Price before VAT', pounds(t.net)) + row('VAT at 20%', pounds(t.vat)) : '',
    row(t.vat ? 'Total including VAT' : 'Total', pounds(t.gross), !t.deposit),
    t.deposit ? row('Deposit already paid', `−${pounds(t.deposit)}`) + row(inv.status === 'paid' ? 'Balance paid' : 'Left to pay', pounds(t.due), true) : '',
  ].join('')
  const billedTo = inv.customerName || inv.customerAddress
    ? `<div><h2 class="text-xs uppercase tracking-widest text-[#5E6A5B]">Billed to</h2><p class="mt-2 text-[15px] leading-relaxed text-[#263E34]">${inv.customerName ? `${escapeHtml(inv.customerName)}<br>` : ''}${lines(inv.customerAddress)}</p></div>`
    : ''
  const payment = inv.status === 'issued' && inv.paymentDetails
    ? `<section aria-labelledby="pay-title" class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5"><h2 id="pay-title" class="flex items-center gap-2 text-lg font-normal tracking-tight">${icon('landmark', 18, 'text-[#244B3D]')}How to pay</h2><p class="mt-3 text-[15px] leading-relaxed text-[#263E34]">${lines(inv.paymentDetails)}</p><p class="mt-3 text-sm text-[#5E6A5B]">Use <strong class="font-medium text-[#263E34]">${escapeHtml(inv.number)}</strong> as the payment reference.</p></section>`
    : ''

  const body = `
      <style>
        @media print {
          body > header, body > footer, header[role="banner"], footer, nav, #cookie-banner, [data-no-print] { display: none !important; }
          body { background: #FFFFFF !important; }
          #invoice { padding-top: 0 !important; }
        }
      </style>
      <article id="invoice" aria-labelledby="invoice-title" class="mx-auto flex max-w-3xl flex-col gap-7 py-10">
        <div class="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#5E6A5B]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>${inv.status === 'paid' ? 'Receipt' : 'Invoice'} ${escapeHtml(inv.number)}</p>
            <h1 id="invoice-title" class="mt-4 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(inv.businessName)}</h1>
            <p class="mt-2 text-[15px] leading-relaxed text-[#5E6A5B]">${lines(inv.businessAddress)}${inv.vatNumber ? `<br>VAT number ${escapeHtml(inv.vatNumber)}` : ''}</p>
          </div>
          <dl class="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm">
            <dt class="text-[#5E6A5B]">Issued</dt><dd class="text-[#263E34]">${escapeHtml(longDate(inv.issuedOn))}</dd>
            <dt class="text-[#5E6A5B]">Due</dt><dd class="text-[#263E34]">${inv.dueOn <= inv.issuedOn ? 'On receipt' : escapeHtml(longDate(inv.dueOn))}</dd>
          </dl>
        </div>
        ${banner(inv, t.due)}
        ${billedTo}
        <section aria-labelledby="job-title" class="flex flex-col gap-2 border-t border-[#DDE2D5] pt-6">
          <h2 id="job-title" class="text-lg font-normal tracking-tight">${escapeHtml(inv.title)}</h2>
          ${inv.details ? `<p class="whitespace-pre-line text-[15px] leading-relaxed text-[#263E34]">${escapeHtml(inv.details)}</p>` : ''}
          <dl class="mt-3 flex flex-col divide-y divide-[#DDE2D5] border-y border-[#DDE2D5]">${money}</dl>
          ${!t.vat ? `<p class="text-xs text-[#5E6A5B]">No VAT charged.</p>` : ''}
        </section>
        ${payment}
        <div data-no-print class="flex flex-wrap gap-3">
          <button type="button" onclick="window.print()" class="${quiet}">${icon('printer', 16)}Print or save as PDF</button>
          <a href="/q/${encodeURIComponent(inv.quoteId)}" class="${quiet}">${icon('file-text', 16)}See the original quote</a>
        </div>
        <p class="text-xs leading-relaxed text-[#5E6A5B]">Made with Hobwell’s free invoicing for local trades. Hobwell doesn’t take payment for this job and isn’t a party to it: you pay ${escapeHtml(inv.businessName)} directly. <a href="/privacy#quote-links" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Privacy</a></p>
      </article>`

  return renderPage(
    template,
    { title: `${inv.status === 'paid' ? 'Receipt' : 'Invoice'} ${inv.number} from ${inv.businessName} — Hobwell`, description: `${inv.status === 'paid' ? 'Receipt' : 'Invoice'} from ${inv.businessName} for ${inv.title}.`, url: `${origin}/i/${inv.id}`, noindex: true },
    body,
  )
}
