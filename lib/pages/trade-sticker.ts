import 'server-only'
import type { OpenTrade } from '@/lib/open-standard'
import { escapeHtml } from '@/lib/page-template'
import { qrSvg, recordUrl } from '@/lib/pages/record'

// /r/<id>/sticker: a printable sheet for a checked business. Two van-dashboard stickers and eight small "quote
// stamps" for quotes and invoices, each with a QR code that opens the live record. Printed at home on sticker or
// plain paper. The record only shows while ID and insurance are checked and current, so a sticker never outlives
// the checks: scan an old one and the page says the record isn't available.

export async function tradeStickerPage(trade: OpenTrade, origin: string) {
  const qr = await qrSvg(`${recordUrl(origin, trade.id)}?utm_source=sticker&utm_medium=print`)
  const name = escapeHtml(trade.businessName)
  const checks = trade.companyNumber ? 'ID, insurance and company record checked' : 'ID and insurance checked'
  const no = escapeHtml(trade.id.slice(3, 9).toUpperCase())
  const van = `
      <div class="van">
        <p class="brand">hobwell<span>.</span></p>
        <p class="stamp">Checked</p>
        <p class="checks">${checks}</p>
        <div class="qr">${qr}</div>
        <p class="scan">Scan to verify on Hobwell</p>
        <p class="name">${name}</p>
        <p class="no">Record No. ${no}</p>
      </div>`
  const stamp = `
      <div class="stamp-card">
        <div class="qr-sm">${qr}</div>
        <div class="txt">
          <p class="brand-sm">hobwell<span>.</span> <b>Checked</b></p>
          <p class="checks-sm">${checks}</p>
          <p class="scan-sm">Scan to verify · ${name}</p>
        </div>
      </div>`
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Stickers: ${name} — Hobwell</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; color: #1B3B30; background: #FAF9F6; }
    main { max-width: 190mm; margin: 0 auto; padding: 24px 16px; }
    p { margin: 0; }
    .intro { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; font-size: 15px; line-height: 1.5; color: #465245; }
    .intro p { max-width: 120mm; }
    .intro button { border: 0; border-radius: 999px; background: #244B3D; color: #FFFFFF; padding: 12px 20px; font: inherit; font-size: 14px; cursor: pointer; }
    .vans { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6mm; margin-bottom: 6mm; }
    .van { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 1.5mm; padding: 6mm 5mm; border: 0.4mm dashed #929E73; border-radius: 4mm; background: #FFFFFF; break-inside: avoid; }
    .brand { font-size: 16pt; letter-spacing: -0.02em; }
    .brand span, .brand-sm span { color: #929E73; }
    .stamp { margin-top: 1mm !important; border: 0.7mm solid #244B3D; border-radius: 2mm; padding: 1mm 4mm; font-size: 13pt; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: #244B3D; }
    .checks { font-size: 10.5pt; line-height: 1.3; max-width: 70mm; }
    .qr { width: 48mm; height: 48mm; }
    .qr svg, .qr-sm svg { width: 100%; height: 100%; display: block; }
    .scan { font-size: 11pt; font-weight: 600; }
    .name { font-size: 10pt; color: #263E34; }
    .no { font-size: 8pt; letter-spacing: 0.1em; color: #465245; }
    .stamps { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4mm; }
    .stamp-card { display: flex; align-items: center; gap: 3mm; height: 30mm; padding: 3mm; border: 0.4mm dashed #929E73; border-radius: 3mm; background: #FFFFFF; break-inside: avoid; }
    .qr-sm { width: 24mm; height: 24mm; flex-shrink: 0; }
    .txt { min-width: 0; display: flex; flex-direction: column; gap: 0.8mm; }
    .brand-sm { font-size: 11pt; }
    .brand-sm b { margin-left: 1mm; font-size: 8pt; letter-spacing: 0.18em; text-transform: uppercase; color: #244B3D; }
    .checks-sm { font-size: 8.5pt; line-height: 1.25; }
    .scan-sm { font-size: 7.5pt; color: #465245; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    @media print { body { background: #FFFFFF; } main { padding: 0; } .intro { display: none; } }
  </style>
</head>
<body>
  <main>
    <div class="intro">
      <p>Print on sticker paper (or plain paper and tape). Put a big one on your van dashboard or window, and the small ones on quotes, invoices and your toolbox. Anyone who scans one sees your live checks on Hobwell.</p>
      <button type="button" onclick="print()">Print stickers</button>
    </div>
    <div class="vans">${van.repeat(2)}</div>
    <div class="stamps">${stamp.repeat(8)}</div>
  </main>
</body>
</html>`
}
