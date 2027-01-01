// "Check again before your next payment": a calendar file (.ics) the homeowner adds to their own calendar, with a link
// back to the company's check (runs/2027-01-01-calendar-reminder.md). Nothing is stored; the file is built from the
// query and served, because iPhones won't open a calendar file made in the browser.

const NUMBER = /^(\d{8}|[A-Z]{2}\d{6})$/
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Calendar text fields: no control characters, RFC 5545 escaping, a sensible length. */
const icsText = (s: string) =>
  s
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .slice(0, 120)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')

export function GET(req: Request) {
  const url = new URL(req.url)
  const number = (url.searchParams.get('n') || '').toUpperCase().replace(/\s+/g, '')
  const date = url.searchParams.get('date') || ''
  const name = (url.searchParams.get('name') || '').trim() || `company ${number}`
  const m = DATE.exec(date)
  if (!NUMBER.test(number) || !m) return new Response('Bad request', { status: 400 })

  const day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  const today = new Date()
  const limit = new Date(Date.UTC(today.getUTCFullYear() + 2, today.getUTCMonth(), today.getUTCDate()))
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date || day > limit) return new Response('Bad request', { status: 400 })

  const ymd = date.replace(/-/g, '')
  const link = `https://hobwell.co.uk/check/${number}?utm_source=calendar&utm_medium=reminder`
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hobwell//Payment reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@hobwell.co.uk`,
    `DTSTAMP:${stamp}`,
    // Floating local time: 9am wherever the homeowner is.
    `DTSTART:${ymd}T090000`,
    `DTEND:${ymd}T091500`,
    `SUMMARY:${icsText(`Check ${name} again before paying`)}`,
    `DESCRIPTION:${icsText('Before your next payment, check the company’s official record is still clear:')} ${link}`,
    `URL:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`Check ${name} again before paying`)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return new Response(lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="hobwell-check-${number}.ics"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
