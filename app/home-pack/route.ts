import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { homePack } from '@/lib/home-pack'
import { escapeHtml } from '@/lib/page-template'
import { qrSvg } from '@/lib/pages/record'

// The printable Home Work Pack (lib/home-pack.ts). Private: signed-in homeowners only, never cached or indexed.
const day = (iso: string | null | undefined) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null)
const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return new Response(null, { status: 303, headers: { Location: '/sign-in?next=/home-pack', 'Cache-Control': 'no-store' } })
  const pack = await homePack(userId)
  const origin = siteOrigin(req)
  let body: string
  if (!pack || !pack.ok) {
    body = `<section class="note"><h2>Confirm your email first</h2><p>Your pack collects the jobs signed off from your email address, so we need to know it’s yours. Open the confirmation email we sent when you joined, or <a href="/account#settings">ask for a new one in your account</a>.</p></section>`
  } else if (!pack.jobs.length) {
    body = `<section class="note"><h2>No signed-off jobs yet</h2><p>When a business on Hobwell finishes a job for you, you’ll get an email to sign it off. Each job you sign off gets a receipt signed by Hobwell, and appears here. Ask the businesses you use to send you their Hobwell sign-off when they finish. Not sure which certificates you should have? See <a href="/guides/paperwork-to-keep-for-home-work">what paperwork to keep for work on your home</a>.</p></section>`
  } else {
    const cards = await Promise.all(
      pack.jobs.map(async j => {
        const s = j.credential?.credentialSubject
        const url = `${origin}/receipt/${j.id}`
        const qr = await qrSvg(url)
        const rows = [
          ['Done by', s ? `${escapeHtml(s.business.name)}${s.business.companyNumber ? ` (company ${escapeHtml(s.business.companyNumber)})` : ''}` : null],
          ['Trade', s?.trade ? escapeHtml(s.trade) : null],
          ['Area', s?.area ? escapeHtml(s.area) : null],
          ['Work', s ? [day(s.startedOn), day(s.finishedOn)].filter(Boolean).join(' to ') || null : null],
          ['Signed off', day(s?.customer.signedOn)],
          ['Warranty', s?.warrantyUntil ? `until ${day(s.warrantyUntil)}` : null],
          ['Parts', s?.parts ? escapeHtml(s.parts) : null],
          ['Checks', s?.business.checks.length ? escapeHtml(s.business.checks.join(', ')) : null],
          ['Certificates', j.certificates.length ? j.certificates.map(c => `<a href="${escapeHtml(c.url)}">${escapeHtml(c.label)}${c.reference ? ` (ref. ${escapeHtml(c.reference)})` : ''}</a>`).join('<br>') : 'none attached: ask the business for any certificate the work needed'],
          ['Problems', s?.trail.length ? escapeHtml(s.trail.map(t => `${t.type === 'problem' ? 'reported' : 'put right'} ${day(t.on)}`).join('; ')) : 'none reported'],
        ].filter(([, v]) => v)
        return `<article class="job"><div class="main"><h2>${escapeHtml(s?.work ?? 'Signed-off job')}</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="sig">${j.verified ? 'Receipt signature valid' : 'Receipt signature could not be checked'} · ${escapeHtml(url.replace(/^https?:[/][/]/, ''))}</p></div><div class="qr" aria-hidden="true">${qr}</div></article>`
      }),
    )
    body = `<p class="lede">${pack.jobs.length} job${pack.jobs.length === 1 ? '' : 's'} signed off through Hobwell, newest first. Each has a receipt signed by Hobwell: scan its code, or open the link, to check it hasn’t been changed. Prices and private notes are never included.</p>${cards.join('')}<p class="foot">For conveyancers and surveyors: each receipt is a W3C Verifiable Credential signed with Ed25519. The signed receipts are in <a href="/home-pack/receipts.json">receipts.json</a>; check them against Hobwell’s public keys at ${escapeHtml(origin.replace(/^https?:[/][/]/, ''))}/.well-known/hobwell-keys.json. Certificates the law requires (for example an Electrical Installation Certificate, a Gas Safe record or a Building Regulations completion certificate) should be kept with this pack.</p>`
  }
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your Home Work Pack: Hobwell</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/hobwell/vendor/fonts.css">
<style>
  :root { --green: #244B3D; --deep: #1B3B30; --sage: #929E73; --wash: #F0F3E9; --paper: #FAF9F6; --ink: #263E34; --muted: #4E5B4C; --line: #DDE2D5; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #E9ECE3; color: var(--ink); font-family: 'DM Sans', sans-serif; font-size: 14px; line-height: 1.5; padding: 24px 12px; }
  .bar { max-width: 210mm; margin: 0 auto 12px; display: flex; gap: 10px; justify-content: space-between; align-items: center; flex-wrap: wrap; }
  .bar a { color: var(--green); } .bar button { font: inherit; padding: 8px 16px; border-radius: 999px; border: 0; background: var(--green); color: #fff; cursor: pointer; }
  main { max-width: 210mm; margin: 0 auto; background: var(--paper); padding: 14mm; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 6px 30px rgba(38, 62, 52, 0.12); }
  header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--line); padding-bottom: 10px; gap: 12px; flex-wrap: wrap; }
  .brand { font-weight: 650; font-size: 20px; letter-spacing: -0.035em; color: var(--deep); } .brand span { color: #E9A23B; }
  h1 { font-family: 'Manrope', sans-serif; font-weight: 600; font-size: 26px; letter-spacing: -0.02em; color: var(--deep); }
  .meta, .lede, .foot, .sig { color: var(--muted); } .foot { font-size: 12px; border-top: 1px solid var(--line); padding-top: 10px; } .foot a { color: var(--green); }
  .job { display: flex; gap: 14px; justify-content: space-between; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: #fff; break-inside: avoid; }
  .job h2 { font-family: 'Manrope', sans-serif; font-weight: 600; font-size: 17px; color: var(--deep); margin-bottom: 6px; }
  dl { display: grid; grid-template-columns: 7rem minmax(0, 1fr); gap: 2px 10px; } dt { color: var(--muted); } dd { color: var(--ink); } dd a { color: var(--green); }
  .sig { font-size: 12px; margin-top: 6px; } .qr svg { width: 24mm; height: 24mm; display: block; }
  .note { padding: 14px; border-radius: 12px; background: var(--wash); } .note h2 { font-family: 'Manrope', sans-serif; font-size: 17px; margin-bottom: 4px; } .note a { color: var(--green); }
  @page { size: A4; margin: 12mm; }
  @media print { body { background: none; padding: 0; } .bar { display: none; } main { box-shadow: none; padding: 0; max-width: none; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="bar"><a href="/account">Back to your account</a><button type="button" onclick="print()">Print or save as PDF</button></div>
  <main>
    <header><div><div class="brand">hobwell<span>.</span></div><h1>Home Work Pack</h1></div><p class="meta">${pack && pack.ok ? `For ${escapeHtml(pack.email)} · ` : ''}made ${day(new Date().toISOString())}</p></header>
    ${body}
  </main>
</body>
</html>`
  return new Response(html, { headers })
}
