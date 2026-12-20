import { receiptView } from '@/lib/receipts'

// The signed credential itself: the compact JWS anyone can verify, plus its decoded contents for convenience.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await receiptView(id).catch(() => null)
  if (!view?.jws || !view.credential) return Response.json({ error: 'not-found' }, { status: 404, headers: { 'X-Robots-Tag': 'noindex' } })
  return Response.json(
    { jws: view.jws, credential: view.credential, verify: { keys: 'https://hobwell.co.uk/.well-known/hobwell-keys.json', api: 'https://hobwell.co.uk/api/receipts/verify' } },
    { headers: { 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex', 'Access-Control-Allow-Origin': '*' } },
  )
}
