import 'server-only'
import { escapeHtml } from '@/lib/page-template'
import { cardHead, ui } from '@/lib/pages/ui'

// "The paperwork you should get" on guides for regulated work: which certificate comes with the job, who gives it and
// when, and where to check the person doing it. It ends with keeping it in the Home Work Pack, since buyers'
// conveyancers ask for exactly these. Written per guide, because an EICR and a new fuse box give different paperwork.

type Doc = { name: string; detail: string }
type Paperwork = { docs: Doc[]; check?: { label: string; href: string }; answer: string }

const ELECTRICIAN_CHECK = { label: 'how to check an electrician is registered', href: '/guides/check-electrician-registered' }
const GAS_CHECK = { label: 'how to check a Gas Safe engineer', href: '/guides/check-gas-safe-engineer' }
const PART_P_CERT: Doc = { name: 'Building Regulations compliance certificate', detail: 'Sent by the electrician’s scheme (such as NICEIC or NAPIT) after they notify the work, usually within a few weeks. It proves the work meets Part P.' }
const EIC: Doc = { name: 'Electrical Installation Certificate (EIC)', detail: 'From the electrician when the work is finished, with the test results for every circuit.' }

export const PAPERWORK: Record<string, Paperwork> = {
  'eicr-cost': {
    docs: [{ name: 'Electrical Installation Condition Report (EICR)', detail: 'The report itself, listing anything found as C1, C2, C3 or FI. Landlords need a new one at least every 5 years and must give tenants a copy within 28 days.' }],
    check: ELECTRICIAN_CHECK,
    answer: 'Yes: the EICR is the certificate. It lists anything found and says whether the installation is satisfactory. Keep it, and give a copy to tenants within 28 days if you’re a landlord.',
  },
  'consumer-unit-replacement-cost': {
    docs: [EIC, PART_P_CERT],
    check: ELECTRICIAN_CHECK,
    answer: 'Yes. You should get an Electrical Installation Certificate when the work is finished, and a Building Regulations compliance certificate, because a new consumer unit is notifiable under Part P.',
  },
  'house-rewire-cost': {
    docs: [EIC, PART_P_CERT],
    check: ELECTRICIAN_CHECK,
    answer: 'Yes. A rewire is notifiable under Part P, so you should get an Electrical Installation Certificate on completion and a Building Regulations compliance certificate afterwards.',
  },
  'boiler-replacement-cost': {
    docs: [
      { name: 'Building Regulations compliance certificate', detail: 'Your Gas Safe engineer registers the new boiler, and the certificate is posted to you, usually within a few weeks.' },
      { name: 'Benchmark commissioning checklist', detail: 'Filled in by the engineer when they set the boiler up. Manufacturers often ask for it to honour the warranty.' },
      { name: 'Warranty registration', detail: 'Ask whether they register the warranty with the manufacturer, or whether you need to.' },
    ],
    check: GAS_CHECK,
    answer: 'Yes. A new gas boiler is notifiable, so your Gas Safe engineer registers it and you receive a Building Regulations compliance certificate, plus the completed Benchmark commissioning checklist.',
  },
  'boiler-service-cost': {
    docs: [{ name: 'Service record', detail: 'The engineer fills in the service section of your Benchmark checklist, or gives you a service report. Keep it: most boiler warranties need a yearly service.' }],
    check: GAS_CHECK,
    answer: 'You should get a service record, usually in the service section of the boiler’s Benchmark checklist. It isn’t a legal certificate for homeowners, but most warranties need one every year.',
  },
  'landlord-gas-safety-certificate-cost': {
    docs: [{ name: 'Landlord Gas Safety Record (often called a CP12)', detail: 'Needed every 12 months. Give existing tenants a copy within 28 days, and new tenants before they move in.' }],
    check: GAS_CHECK,
    answer: 'Yes: the Landlord Gas Safety Record. You need a new one every 12 months, and tenants must get a copy within 28 days of the check, or before they move in.',
  },
  'air-conditioning-installation-cost': {
    docs: [
      { name: 'Installation and commissioning record', detail: 'From an F-Gas certified installer, who by law must handle the refrigerant.' },
      { name: 'Electrical Installation Certificate (if a new circuit is added)', detail: 'A new circuit for the unit is notifiable under Part P, so you should also get a Building Regulations compliance certificate.' },
    ],
    answer: 'You should get an installation and commissioning record from an F-Gas certified installer. If they add a new electrical circuit, you should also get an Electrical Installation Certificate and a Building Regulations compliance certificate.',
  },
  'house-extension-cost': {
    docs: [
      { name: 'Building Regulations completion certificate', detail: 'From building control (the council or an approved inspector) after the final inspection.' },
      { name: 'Planning permission or a Lawful Development Certificate', detail: 'If the extension needed one. Keep the decision notice and approved plans.' },
      { name: 'Electrical and gas certificates', detail: 'An Electrical Installation Certificate for new electrics, and a Gas Safe record for any gas work.' },
    ],
    answer: 'Yes. You should get a Building Regulations completion certificate from building control, plus certificates for any new electrics or gas work, and your planning paperwork if it needed permission.',
  },
  'loft-conversion-cost': {
    docs: [
      { name: 'Building Regulations completion certificate', detail: 'From building control after the final inspection. It covers structure, fire safety, stairs and insulation.' },
      { name: 'Electrical Installation Certificate', detail: 'For new circuits, lights and sockets in the loft.' },
      { name: 'Planning permission or a Lawful Development Certificate', detail: 'If you needed permission, or want proof it was permitted development.' },
    ],
    answer: 'Yes. A loft conversion needs Building Regulations approval, so you should get a completion certificate from building control, plus an Electrical Installation Certificate for the new electrics.',
  },
}

export const paperworkFor = (slug: string) => PAPERWORK[slug] ?? null

const link = 'text-[#244B3D] underline decoration-[#929E73] underline-offset-4'

export function paperworkSection(slug: string) {
  const p = PAPERWORK[slug]
  if (!p) return ''
  return `
        <section aria-labelledby="paperwork-title" class="mt-12 ${ui.card} p-6 sm:p-8">
          ${cardHead('The paperwork', `${p.docs.length} to keep`)}
          <h2 id="paperwork-title" class="mt-5 ${ui.h3}">The paperwork you should get</h2>
          <ul class="mt-4 flex flex-col divide-y divide-[#EEF0E9]">
            ${p.docs.map(d => `<li class="py-3"><p class="text-[15px] text-[#263E34]">${escapeHtml(d.name)}</p><p class="mt-1 text-sm leading-relaxed text-[#465245]">${escapeHtml(d.detail)}</p></li>`).join('')}
          </ul>
          <p class="mt-4 text-sm leading-relaxed text-[#465245]">Ask for it on the quote, so it’s part of the job. Our <a href="/tools/quote-analyser" class="${link}">quote analyser</a> asks who signs the work off.${p.check ? ` Before they start, see <a href="${p.check.href}" class="${link}">${escapeHtml(p.check.label)}</a>.` : ''}</p>
          <p class="mt-3 rounded-2xl bg-[#F0F3E9] p-4 text-sm leading-relaxed text-[#263E34]">You’ll need these when you sell or remortgage: buyers’ conveyancers ask for them. When a business on Hobwell finishes the job, they can attach the certificate and you sign the work off, so it’s kept in your <a href="/home-pack" class="${link}">Home Work Pack</a> with a signed receipt. Read <a href="/guides/paperwork-to-keep-for-home-work" class="${link}">what paperwork to keep for work on your home</a>.</p>
        </section>`
}
