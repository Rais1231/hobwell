import { siteOrigin } from '@/lib/check/public-report'
import { DISTRICT } from '@/lib/leaflets'
import { qrSvg } from '@/lib/pages/record'

// A printable door leaflet for one postcode district (A5, two to an A4 sheet). Unaddressed: it goes through every
// door in the area, chosen from planning approvals in admin. Not indexed.
export async function GET(req: Request, { params }: { params: Promise<{ district: string }> }) {
  const district = (await params).district.toUpperCase()
  if (!DISTRICT.test(district)) return new Response('Not found', { status: 404 })
  const origin = siteOrigin(req)
  const host = new URL(origin).host.replace(/^www\./, '')
  const qr = await qrSvg(`${origin}/d/${district.toLowerCase()}`)
  const card = `
    <section class="card">
      <div class="brand">hobwell<span>.</span></div>
      <p class="eyebrow">For homes in ${district}</p>
      <h1>Planning an extension, a loft or a new kitchen?</h1>
      <p class="lede">Check the builder and the price <b>before you pay a deposit</b>. Free, in a minute, from the official records.</p>
      <ul>
        <li><b>Is the company sound?</b> Its Companies House record in plain English: how long it’s traded, overdue accounts, warning signs.</li>
        <li><b>Is the price fair?</b> Your quote against typical UK prices for the job.</li>
        <li><b>What’s missing?</b> Paste the quote and see what it should say about VAT, payments, guarantees and insurance.</li>
      </ul>
      <div class="cta"><div class="qr" aria-hidden="true">${qr}</div><div><p class="scan">Scan to check a quote</p><p class="url">${host}/d/${district.toLowerCase()}</p><p class="wa">Or send the quote on WhatsApp: +44 7561 453337</p></div></div>
      <p class="foot">Hobwell never holds your money and charges homeowners nothing. Hobwell Ltd, High Wycombe · hello@hobwell.co.uk</p>
    </section>`
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Door leaflet for ${district}: Hobwell</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/hobwell/vendor/fonts.css">
<style>
  :root { --green: #244B3D; --deep: #1B3B30; --sage: #929E73; --wash: #F0F3E9; --paper: #FAF9F6; --ink: #263E34; --muted: #465245; --line: #DDE2D5; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #E9ECE3; color: var(--ink); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; line-height: 1.5; padding: 20px 12px; }
  .bar { max-width: 210mm; margin: 0 auto 12px; display: flex; gap: 8px; justify-content: flex-end; }
  .bar button { font: inherit; padding: 8px 16px; border-radius: 999px; border: 0; background: var(--green); color: #fff; cursor: pointer; }
  .sheet { max-width: 210mm; margin: 0 auto; display: flex; flex-direction: column; background: #fff; box-shadow: 0 6px 30px rgba(38, 62, 52, 0.12); }
  .card { height: 148.5mm; padding: 11mm 14mm; display: flex; flex-direction: column; gap: 9px; background: var(--paper); border-bottom: 1px dashed var(--line); }
  .brand { font-weight: 650; font-size: 20px; letter-spacing: -0.035em; color: var(--deep); } .brand span { color: #D8C796; }
  .eyebrow { font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); }
  h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 24px; line-height: 1.12; letter-spacing: -0.02em; color: var(--deep); max-width: 22ch; }
  .lede { font-size: 15px; max-width: 48ch; }
  ul { list-style: none; display: flex; flex-direction: column; gap: 5px; max-width: 62ch; }
  li { padding-left: 14px; position: relative; color: var(--muted); } li::before { content: ''; position: absolute; left: 0; top: 7px; width: 6px; height: 6px; border-radius: 50%; background: var(--sage); }
  li b { color: var(--ink); font-weight: 600; }
  .cta { margin-top: auto; display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 14px; background: var(--wash); }
  .qr svg { width: 26mm; height: 26mm; display: block; border-radius: 6px; }
  .scan { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 16px; color: var(--deep); }
  .url { font-size: 13px; color: var(--green); } .wa { font-size: 12px; color: var(--muted); }
  .foot { font-size: 10px; color: var(--muted); }
  @page { size: A4; margin: 0; }
  @media print { body { background: none; padding: 0; } .bar { display: none; } .sheet { box-shadow: none; max-width: none; width: 210mm; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="bar"><button type="button" onclick="print()">Print or save as PDF (two leaflets per A4 sheet)</button></div>
  <main class="sheet">${card}${card}</main>
</body>
</html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } })
}
