import { clientIp, limited } from '@/lib/rate-limit'
import { checkVerification } from '@/lib/verification'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' }

// POST { "jws": "<statement>" } → whether it's a genuine Hobwell verification, whether it has expired, and what it says.
export async function POST(req: Request) {
  if (await limited(`verify-check:${clientIp(req)}`, 120)) return Response.json({ valid: false, reason: 'rate-limited' }, { status: 429, headers: cors })
  const body = (await req.json().catch(() => null)) as { jws?: unknown } | null
  const result = checkVerification(body?.jws)
  return Response.json(result, { status: result.valid ? 200 : 422, headers: cors })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors })
}
