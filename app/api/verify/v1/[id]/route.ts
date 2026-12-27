import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { issueVerification, verifyUrl } from '@/lib/verification'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Cache-Control': 'no-store' }

// GET → a fresh, signed verification of one listed business. ?download=1 returns just the signed statement as a file.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (await limited(`verify-api:${clientIp(req)}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: cors })
  const origin = siteOrigin(req)
  const v = await issueVerification(id, path => `${origin}${path}`).catch(() => null)
  if (!v) return Response.json({ error: 'not-listed' }, { status: 404, headers: cors })
  if (new URL(req.url).searchParams.get('download') === '1') {
    return new Response(v.jws, {
      headers: { ...cors, 'Content-Type': 'application/vc+jwt', 'Content-Disposition': `attachment; filename="hobwell-verification-${v.id}-${v.credential.validFrom.slice(0, 10)}.jwt"` },
    })
  }
  return Response.json(
    { jws: v.jws, credential: v.credential, page: verifyUrl(v.id), keys: `${origin}/.well-known/hobwell-keys.json`, check: `${origin}/api/verify/v1` },
    { headers: cors },
  )
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors })
}
