import { confirmPage } from '@/lib/pages/message'
import { limited } from '@/lib/rate-limit'
import { unsubscribeByToken } from '@/lib/reminders'

const page = (title: string, text: string) =>
  new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} — Hobwell</title></head><body style="margin:0;background:#FAF9F6;color:#263E34;font:16px/1.6 system-ui,sans-serif"><main style="max-width:32rem;margin:15vh auto;padding:0 1.5rem"><p style="color:#929E73;letter-spacing:.14em;text-transform:uppercase;font-size:12px">Hobwell</p><h1 style="font-weight:400;font-size:28px;margin:.25em 0">${title}</h1><p style="color:#465245">${text}</p><p><a href="/account#checkins" style="color:#244B3D">Manage your check-ins</a></p></main></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )

// One-click unsubscribe from reminder emails. Works without signing in; the token is private to that person's emails.
// The button on the page above, and mail apps' own one-click "Unsubscribe", both land here.
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (await limited(`unsubscribe:${ip}`, 30)) return page('Please try again shortly', 'Too many requests just now.')
  const token = new URL(req.url).searchParams.get('t') ?? ''
  const done = await unsubscribeByToken(token)
  return done
    ? page('Reminder emails are off', 'You won’t get check-in emails from Hobwell any more. Your check-ins are still saved, and you can turn emails back on any time.')
    : page('That link didn’t work', 'It may be out of date. You can turn reminder emails off from your account instead.')
}

// Opening the link only asks for confirmation: mail scanners and link previews open every link in an email, so a plain
// visit must never change anything (RFC 8058, OWASP). The button posts to this same address.
export async function GET(req: Request) {
  const url = new URL(req.url)
  return confirmPage('Stop reminder emails?', 'Press the button to stop them. Nothing changes until you do.', url.pathname + url.search, 'Stop the emails', { href: '/', label: 'Back to Hobwell' })
}
