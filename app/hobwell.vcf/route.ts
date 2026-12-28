// A contact card for Hobwell's WhatsApp quote checker, so homeowners can save the number in one tap (linked from
// the WhatsApp replies). Static, public, and contains only Hobwell's own details.
const CARD = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:;Hobwell quote checker;;;',
  'FN:Hobwell quote checker',
  'ORG:Hobwell',
  'TEL;TYPE=CELL,VOICE:+447561453337',
  'EMAIL;TYPE=INTERNET:hello@hobwell.co.uk',
  'URL:https://hobwell.co.uk',
  'NOTE:Send a builder’s quote (text\\, PDF or photo) on WhatsApp and get the company check and a fair-price verdict. Free.',
  'END:VCARD',
].join('\r\n')

export function GET() {
  return new Response(CARD + '\r\n', {
    headers: { 'Content-Type': 'text/vcard; charset=utf-8', 'Content-Disposition': 'inline; filename="hobwell.vcf"', 'Cache-Control': 'public, max-age=86400' },
  })
}
