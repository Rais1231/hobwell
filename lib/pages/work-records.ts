import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import type { WorkRecord } from '@/lib/signoffs'

// The "Work records signed off by customers" section on a company check page (/check/<number>), for a company
// a listed business has claimed. Anonymised: job, trade, postcode district, month and the customer's answers.

const icon = (name: string, size = 16, extra = '') => `<i data-lucide="${name}" class="shrink-0 ${extra}" style="width:${size}px;height:${size}px"></i>`
const OUTCOME: Record<WorkRecord['outcome'], [string, string, string]> = {
  kept: ['Promise kept', 'check', 'bg-[#FBF1DE] text-[#1E4A3E]'],
  resolved: ['Put right', 'wrench', 'bg-[#FBF1DE] text-[#1E4A3E]'],
  open: ['Problem open', 'clock', 'bg-[#FAF0DF] text-[#5C4A2E]'],
  'not-as-agreed': ['Not as agreed', 'triangle-alert', 'bg-[#FAF0DF] text-[#5C4A2E]'],
}
const month = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

export function workRecordsHtml(records: WorkRecord[]) {
  if (!records.length) return ''
  const kept = records.filter(r => r.outcome === 'kept' || r.outcome === 'resolved').length
  const items = records
    .map(r => {
      const [label, iconName, tone] = OUTCOME[r.outcome]
      const detail = [r.priceKept === true ? 'Price stayed as agreed' : r.priceKept === false ? 'Price changed from the agreed price' : null, [r.trade, r.area].filter(Boolean).join(', ')].filter(Boolean).join(' · ')
      const reply = r.reply ? `<blockquote class="mt-2 border-l-2 border-[#EADFC6] pl-3 text-sm leading-relaxed text-[#3F5C53]"><span class="block text-xs uppercase tracking-widest">Reply from ${escapeHtml(r.businessName)} · ${escapeHtml(month(r.reply.month))}</span>${escapeHtml(r.reply.text)}</blockquote>` : ''
      const receipt = `<a href="/receipt/${encodeURIComponent(r.receiptId)}" class="mt-1 inline-flex items-center gap-1 text-sm text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">${icon('badge-check', 14)}View signed receipt</a>`
      return `<li class="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"><span class="min-w-0"><span class="block text-[15px] text-[#1E4A3E]">${escapeHtml(r.title)}</span><span class="block text-sm text-[#3F5C53]">${escapeHtml(detail)} · ${escapeHtml(month(r.month))}</span>${receipt}${reply}</span><span class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${tone}">${icon(iconName, 12)}${label}</span></li>`
    })
    .join('')
  return `
          <section id="work-records" aria-labelledby="work-records-title" class="mt-6 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-6">
            <h2 id="work-records-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] flex items-center gap-2 text-lg font-bold tracking-[-0.01em]">${icon('pen-line', 18, 'text-[#1E4A3E]')}Work records signed off by customers</h2>
            <p class="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#3F5C53]">${kept} of the ${records.length} most recent published ${records.length === 1 ? 'record was' : 'records were'} done as agreed or put right. Each one was signed off by the customer from their own inbox and published with their permission. Names and addresses are never shown. Each has a signed receipt anyone can check hasn’t been changed.</p>
            <ul class="mt-2 flex flex-col divide-y divide-[#EADFC6]">${items}</ul>
          </section>`
}
