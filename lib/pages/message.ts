import { escapeHtml } from '@/lib/page-template'

/** A small standalone page for one-click email links and not-found states. Never indexed or cached. */
export function messagePage(title: string, text: string, link: { href: string; label: string }, status = 200) {
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} — Hobwell</title></head><body style="margin:0;background:#FFF9EE;color:#1E4A3E;font:16px/1.6 system-ui,sans-serif"><main style="max-width:32rem;margin:15vh auto;padding:0 1.5rem"><p style="color:#2E6A56;letter-spacing:.14em;text-transform:uppercase;font-size:12px">Hobwell</p><h1 style="font-weight:400;font-size:28px;margin:.25em 0">${escapeHtml(title)}</h1><p style="color:#3F5C53">${escapeHtml(text)}</p><p><a href="${escapeHtml(link.href)}" style="color:#1E4A3E">${escapeHtml(link.label)}</a></p></main></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
