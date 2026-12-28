import { checkVat, vatSentence } from '@/lib/check/vat'
import { clientIp, limited } from '@/lib/rate-limit'

// GET ?n=123456789&company=… → whether a VAT number is valid (check digits) and, when Hobwell is connected to HMRC,
// registered and to whom. For the "Found on their page" box on company checks.
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams
  const vrn = (p.get('n') ?? '').replace(/\D/g, '')
  if (!/^\d{9}$/.test(vrn)) return Response.json({ error: 'bad-number' }, { status: 400 })
  if (await limited(`check-vat:${clientIp(req)}`, 30)) return Response.json({ error: 'rate-limited' }, { status: 429 })
  const v = await checkVat(vrn, (p.get('company') ?? '').slice(0, 160) || null)
  const sentence = vatSentence(v, true)
  return Response.json({ result: v.result, text: sentence?.text ?? null, serious: sentence?.serious ?? false }, { headers: { 'Cache-Control': 'no-store' } })
}
