import { siteOrigin } from '@/lib/check/public-report'
import { DISTRICT } from '@/lib/leaflets'
import { escapeHtml } from '@/lib/page-template'
import { qrSvg } from '@/lib/pages/record'

// "Share the scaffolding": printable notes (four to an A4 sheet) a homeowner puts through their neighbours' doors
// when scaffolding is going up for their roof, chimney or gutters, so neighbours can have their own high-level work
// done while it's there. It never prints the homeowner's name or address: there's a blank line for them to write
// their house number if they want to. The QR opens a brief with the scaffold note already written. Not indexed.

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export async function GET(req: Request) {
  const url = new URL(req.url)
  const origin = siteOrigin(req)
  const host = new URL(origin).host.replace(/^www\./, '')
  const area = (url.searchParams.get('area') ?? '').toUpperCase().replace(/\s+/g, '')
  const district = DISTRICT.test(area) ? area : ''
  const work = (url.searchParams.get('work') ?? '').replace(/[^\p{L}\p{N} ,&'’()/-]/gu, '').trim().slice(0, 50).toLowerCase() || 'roof'
  const monthParam = url.searchParams.get('month') ?? ''
  const month = MONTH.test(monthParam) ? monthParam : ''
  const when = month ? `around ${new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' })}` : 'in the next few weeks'
  const job = `I’d like to share scaffolding that’s going up nearby${district ? ` in ${district}` : ''} ${when}. The work I need while it’s up: `
  const link = `${origin}/brief?job=${encodeURIComponent(job)}${district ? `&postcode=${encodeURIComponent(district)}` : ''}&utm_source=neighbour-note&utm_medium=print`
  const qr = await qrSvg(link)
  const note = `
    <section class="note">
      <div class="brand">hobwell<span>.</span></div>
      <h1>Scaffolding is going up on your street</h1>
      <p>A neighbour is having ${escapeHtml(work)} work done <b>${escapeHtml(when)}</b>, with scaffolding up for a while.</p>
      <p>If your roof, chimney, gutters, fascias or upstairs windows need work, having it done while the scaffolding is there could <b>save you hundreds of pounds</b>.</p>
      <p class="ask">Ask at number <span class="line"></span></p>
      <div class="cta"><div class="qr" aria-hidden="true">${qr}</div><div><p class="scan">Or post your job free</p><p class="url">${escapeHtml(host)}/brief</p><p class="small">Only trades with checked ID and insurance quote.</p></div></div>
    </section>`
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Notes for your neighbours: Hobwell</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/hobwell/vendor/fonts.css">
<style>
  :root { --green: #244B3D; --deep: #1B3B30; --sage: #929E73; --wash: #F0F3E9; --paper: #FAF9F6; --ink: #263E34; --muted: #465245; --line: #DDE2D5; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #E9ECE3; color: var(--ink); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12px; line-height: 1.45; padding: 20px 12px; }
  .bar { max-width: 210mm; margin: 0 auto 12px; display: flex; flex-wrap: wrap; gap: 10px; align-items: end; justify-content: space-between; }
  .bar form { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
  .bar label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
  .bar input { font: inherit; font-size: 14px; padding: 7px 10px; border-radius: 10px; border: 1px solid var(--line); background: #fff; color: var(--ink); }
  .bar button { font: inherit; font-size: 14px; padding: 8px 16px; border-radius: 999px; border: 1px solid var(--green); background: var(--green); color: #fff; cursor: pointer; }
  .bar button.quiet { background: #fff; color: var(--green); border-color: var(--line); }
  .sheet { max-width: 210mm; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; background: #fff; box-shadow: 0 6px 30px rgba(38, 62, 52, 0.12); }
  .note { height: 148.5mm; padding: 9mm 9mm; display: flex; flex-direction: column; gap: 7px; background: var(--paper); border-right: 1px dashed var(--line); border-bottom: 1px dashed var(--line); }
  .brand { font-weight: 650; font-size: 17px; letter-spacing: -0.035em; color: var(--deep); } .brand span { color: #D8C796; }
  h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 19px; line-height: 1.15; letter-spacing: -0.02em; color: var(--deep); }
  b { color: var(--deep); font-weight: 600; }
  .ask { margin-top: 2px; } .line { display: inline-block; width: 22mm; border-bottom: 1px solid var(--muted); height: 1em; vertical-align: baseline; }
  .cta { margin-top: auto; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 12px; background: var(--wash); }
  .qr svg { width: 22mm; height: 22mm; display: block; border-radius: 5px; }
  .scan { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 14px; color: var(--deep); }
  .url { font-size: 12px; color: var(--green); } .small { font-size: 10px; color: var(--muted); }
  @page { size: A4; margin: 0; }
  @media print { body { background: none; padding: 0; } .bar { display: none; } .sheet { box-shadow: none; max-width: none; width: 210mm; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="bar">
    <form method="get" action="/neighbour-notes">
      <label>The work being done<input name="work" value="${escapeHtml(work)}" maxlength="50"></label>
      <label>When, roughly<input name="month" type="month" value="${escapeHtml(month)}"></label>
      <label>Postcode area<input name="area" value="${escapeHtml(district)}" maxlength="4" size="5" placeholder="HP13"></label>
      <button type="submit" class="quiet">Update notes</button>
    </form>
    <button type="button" onclick="print()">Print or save as PDF (four notes per A4 sheet)</button>
  </div>
  <main class="sheet">${note}${note}${note}${note}</main>
</body>
</html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } })
}
