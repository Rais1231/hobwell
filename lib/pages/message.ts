import { escapeHtml } from '@/lib/page-template'

/** A small standalone page for one-click email links and not-found states. Never indexed or cached. */
export function messagePage(title: string, text: string, link: { href: string; label: string }, status = 200) {
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} — Hobwell</title></head><body style="margin:0;background:#FAF9F6;color:#263E34;font:16px/1.6 system-ui,sans-serif"><main style="max-width:32rem;margin:15vh auto;padding:0 1.5rem"><p style="color:#929E73;letter-spacing:.14em;text-transform:uppercase;font-size:12px">Hobwell</p><h1 style="font-weight:400;font-size:28px;margin:.25em 0">${escapeHtml(title)}</h1><p style="color:#465245">${escapeHtml(text)}</p><p><a href="${escapeHtml(link.href)}" style="color:#244B3D">${escapeHtml(link.label)}</a></p></main></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

/**
 * A page asking the visitor to confirm with one button press (a POST to `action`). Used for unsubscribe links: mail
 * scanners open every link in an email, so a plain visit must never change anything (RFC 8058, OWASP).
 */
export function confirmPage(title: string, text: string, action: string, buttonLabel: string, link: { href: string; label: string }) {
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} — Hobwell</title></head><body style="margin:0;background:#FAF9F6;color:#263E34;font:16px/1.6 system-ui,sans-serif"><main style="max-width:32rem;margin:15vh auto;padding:0 1.5rem"><p style="color:#929E73;letter-spacing:.14em;text-transform:uppercase;font-size:12px">Hobwell</p><h1 style="font-weight:400;font-size:28px;margin:.25em 0">${escapeHtml(title)}</h1><p style="color:#465245">${escapeHtml(text)}</p><form method="post" action="${escapeHtml(action)}"><button type="submit" style="min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#244B3D;color:#fff;font:inherit;cursor:pointer">${escapeHtml(buttonLabel)}</button></form><p><a href="${escapeHtml(link.href)}" style="color:#244B3D">${escapeHtml(link.label)}</a></p></main></body></html>`
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
