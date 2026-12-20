import { clientIp, limited } from '@/lib/rate-limit'
import { verifyReceipt } from '@/lib/receipts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }

// POST { "jws": "<compact JWS>" } → whether it's a genuine Hobwell work receipt, and what it says.
export async function POST(req: Request) {
  if (await limited(`receipt-verify:${clientIp(req)}`, 60)) return Response.json({ valid: false, reason: 'rate-limited' }, { status: 429, headers: cors })
  const body = (await req.json().catch(() => null)) as { jws?: unknown } | null
  const result = verifyReceipt(body?.jws)
  return Response.json(result, { status: result.valid ? 200 : 422, headers: cors })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors })
}
