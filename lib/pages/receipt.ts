import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { button, icon, link, quiet } from '@/lib/pages/micro-tools'
import { qrSvg } from '@/lib/pages/record'
import { ISSUER, receiptUrl, type ReceiptView } from '@/lib/receipts'

// /receipt/<id>: the public, signed receipt for one signed-off job, and /receipt/<id>/sticker: a printable QR
// sticker for the fuse box, boiler cupboard or meter box, so whoever lives there next can see who did the work.

const day = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null)
const monthYear = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '')
const row = (label: string, value: string | null) => (value ? `<div class="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6"><dt class="text-sm text-[#3F5C53] sm:w-48 sm:shrink-0">${escapeHtml(label)}</dt><dd class="text-[15px] leading-relaxed text-[#1E4A3E]">${value}</dd></div>` : '')
const yesNo = (v: boolean | null, yes: string, no: string) => (v === null ? null : escapeHtml(v ? yes : no))

export async function receiptPage(v: ReceiptView) {
  const template = await loadTemplate('town')
  const c = v.credential
  const url = receiptUrl(v.id)
  if (!c) {
    return renderPage(
      template,
      { title: 'Work receipt — Hobwell', description: 'A signed receipt for home work done through Hobwell.', url, noindex: true },
      `<div class="flex flex-col gap-4 py-12"><h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-3xl font-bold tracking-[-0.01em]">Work receipt</h1><p class="max-w-xl text-[15px] leading-relaxed text-[#3F5C53]">This job was signed off, but its signed receipt can’t be shown just now. Please try again later.</p></div>`,
    )
  }
  const s = c.credentialSubject
  const b = s.business
  const trail = s.trail.length
    ? `<ol class="flex flex-col gap-1.5">${s.trail.map(e => `<li>${e.type === 'problem' ? 'Problem reported' : 'Put right'} · ${escapeHtml(day(e.on) ?? '')}</li>`).join('')}</ol>`
    : 'No problems reported.'
  const standingNow = v.today?.companyBlocked ? '<span class="text-[#7B2D22]">Not active on the register today</span>' : 'Active on the register today'
  const back = v.today?.recordId
    ? `<a href="/r/${encodeURIComponent(v.today.recordId)}" class="${button}">${icon('repeat', 16)}Ask ${escapeHtml(b.name)} back</a>`
    : `<a href="/brief" class="${button}">${icon('arrow-right', 16)}Find a checked professional</a>`

  const body = `
    <div class="flex flex-col gap-8 py-10">
      <div>
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#3F5C53]"><span aria-hidden="true" class="h-px w-8 bg-[#E9A23B]"></span>Signed work receipt</p>
        <h1 class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] mt-4 max-w-3xl text-balance text-3xl font-bold leading-tight tracking-[-0.01em] sm:text-4xl">${escapeHtml(s.work)}</h1>
        <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#3F5C53]">By ${escapeHtml(b.name)}${s.area ? ` in ${escapeHtml(s.area)}` : ''}${s.finishedOn ? `, finished ${escapeHtml(day(s.finishedOn) ?? '')}` : ''}. Signed off by the customer and signed by Hobwell.</p>
      </div>

      <p role="status" class="flex items-start gap-2 rounded-xl ${v.verified ? 'bg-[#FBF1DE] text-[#1E4A3E]' : 'bg-[#FAF0DF] text-[#5C4A2E]'} p-4 text-[15px] leading-relaxed">${icon(v.verified ? 'badge-check' : 'alert-triangle', 18, 'mt-0.5')}<span>${v.verified ? `<strong class="font-medium">Genuine.</strong> This receipt’s signature checks out against Hobwell’s public key, so it hasn’t been changed since ${escapeHtml(day(c.validFrom) ?? '')}.` : 'This receipt’s signature could not be checked.'}</span></p>

      <section aria-labelledby="work-title" class="rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7">
        <h2 id="work-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">The work</h2>
        <dl class="mt-2 divide-y divide-[#EADFC6]">
          ${row('Trade', s.trade ? escapeHtml(s.trade) : null)}
          ${row('Area', s.area ? escapeHtml(s.area) : null)}
          ${row('Started', day(s.startedOn))}
          ${row('Finished', day(s.finishedOn))}
          ${row('Parts and materials', s.parts ? escapeHtml(s.parts) : null)}
          ${row('Warranty', s.warrantyUntil ? `Until ${escapeHtml(day(s.warrantyUntil) ?? '')}` : null)}
          ${row('Customer confirmed', [yesNo(s.customer.promiseKept, 'The work was done as promised', 'The work wasn’t done as promised'), yesNo(s.customer.priceKept, 'The price stayed as agreed', 'The price changed from what was agreed')].filter(Boolean).join('<br>') || null)}
          ${row('Signed off', day(s.customer.signedOn))}
          ${row('Problems and fixes', trail)}
        </dl>
      </section>

      <section aria-labelledby="by-title" class="rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7">
        <h2 id="by-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-lg font-bold tracking-[-0.01em]">Who did it</h2>
        <dl class="mt-2 divide-y divide-[#EADFC6]">
          ${row('Business', b.hobwellRecord ? `<a href="${escapeHtml(b.hobwellRecord.replace(ISSUER, ''))}" class="${link}">${escapeHtml(b.name)}</a>` : escapeHtml(b.name))}
          ${row('Company', b.companyNumber ? `<a href="/check/${encodeURIComponent(b.companyNumber)}" class="${link}">${escapeHtml(b.companyNumber)}</a> · ${escapeHtml(b.companyStatus ? `${b.companyStatus} when this receipt was signed` : 'status not recorded')} · ${standingNow}` : null)}
          ${row('Checked by Hobwell', b.checks.length ? escapeHtml(b.checks.join(', ')) : null)}
        </dl>
        <div class="mt-5 flex flex-wrap gap-3">
          ${back}
          <a href="/receipt/${encodeURIComponent(v.id)}/sticker" class="${quiet}">${icon('printer', 16)}Print a sticker for the fuse box or boiler</a>
        </div>
      </section>

      <details class="rounded-2xl bg-[#FBF1DE] p-5 text-[15px] leading-relaxed text-[#3F5C53] sm:p-6">
        <summary class="cursor-pointer text-[#1E4A3E]">Check this receipt yourself</summary>
        <div class="mt-3 flex flex-col gap-3">
          <p>It’s a W3C Verifiable Credential signed with Ed25519 (a compact JWS, type <code class="text-[#1E4A3E]">vc+jwt</code>). Hobwell’s public key is at <a href="/.well-known/hobwell-keys.json" class="${link}">/.well-known/hobwell-keys.json</a>. Download the <a href="/receipt/${encodeURIComponent(v.id)}/credential" class="${link}">signed credential</a>, or send it to <code class="text-[#1E4A3E]">POST /api/receipts/verify</code> to check it.</p>
          <p>It never includes the price, the customer, or anything personal.</p>
        </div>
      </details>
    </div>`

  return renderPage(
    template,
    {
      title: `${s.work}, by ${b.name}: signed work receipt — Hobwell`,
      description: `Signed receipt: ${s.work} by ${b.name}${s.area ? ` in ${s.area}` : ''}${s.finishedOn ? `, finished ${day(s.finishedOn)}` : ''}. Signed off by the customer and verifiable.`,
      url,
      // Only indexable if the customer chose to publish their record.
      noindex: !v.isPublic,
    },
    body,
  )
}

export async function stickerPage(v: ReceiptView) {
  const c = v.credential
  const s = c?.credentialSubject
  const qr = await qrSvg(receiptUrl(v.id))
  const one = `
      <div class="sticker">
        <div class="qr">${qr}</div>
        <div class="text">
          <p class="brand">hobwell.</p>
          <p class="work">${escapeHtml(s?.work ?? 'Work record')}</p>
          <p class="meta">${escapeHtml([s?.business.name, monthYear(s?.finishedOn ?? null)].filter(Boolean).join(' · '))}</p>
          ${s?.warrantyUntil ? `<p class="meta">Warranty until ${escapeHtml(day(s.warrantyUntil) ?? '')}</p>` : ''}
          <p class="scan">Scan for the signed record</p>
        </div>
      </div>`
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Sticker: ${escapeHtml(s?.work ?? 'Work record')} — Hobwell</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'DM Sans', system-ui, sans-serif; color: #16302A; background: #FFF9EE; }
    main { max-width: 190mm; margin: 0 auto; padding: 24px 16px; }
    .intro { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; font-size: 15px; line-height: 1.5; color: #3F5C53; }
    .intro button { border: 0; border-radius: 999px; background: #1E4A3E; color: #FFFFFF; padding: 12px 20px; font: inherit; font-size: 14px; cursor: pointer; }
    .sheet { display: grid; grid-template-columns: repeat(auto-fill, minmax(85mm, 1fr)); gap: 6mm; }
    .sticker { display: flex; align-items: center; gap: 4mm; height: 50mm; padding: 4mm; border: 0.4mm dashed #E9A23B; border-radius: 3mm; background: #FFFFFF; break-inside: avoid; }
    .qr { width: 34mm; height: 34mm; flex-shrink: 0; }
    .qr svg { width: 100%; height: 100%; display: block; }
    .text { min-width: 0; display: flex; flex-direction: column; gap: 1mm; }
    .text p { margin: 0; }
    .brand { font-size: 13pt; letter-spacing: -0.02em; }
    .work { font-size: 10pt; line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
    .meta { font-size: 8.5pt; color: #3F5C53; }
    .scan { margin-top: 1.5mm !important; font-size: 8.5pt; }
    @media print { body { background: #FFFFFF; } main { padding: 0; } .intro { display: none; } }
  </style>
</head>
<body>
  <main>
    <div class="intro">
      <p>Print on sticker paper or plain paper, cut out, and stick one inside the fuse box, boiler cupboard or meter box. Anyone who scans it later sees the signed record.</p>
      <button type="button" onclick="print()">Print stickers</button>
    </div>
    <div class="sheet">${one.repeat(6)}</div>
  </main>
</body>
</html>`
}
