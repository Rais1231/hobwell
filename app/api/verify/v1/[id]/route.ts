import { siteOrigin } from '@/lib/check/public-report'
import { clientIp, limited } from '@/lib/rate-limit'
import { issueAny, verifyUrl } from '@/lib/verification'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Cache-Control': 'no-store' }

// GET → a fresh, signed verification: a listed business by record ID (hw_…), or any UK company by its number.
// ?download=1 returns just the signed statement as a file.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.slice(0, 40)
  if (await limited(`verify-api:${clientIp(req)}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: cors })
  const origin = siteOrigin(req)
  const v = await issueAny(id, path => `${origin}${path}`).catch(() => null)
  if (!v) return Response.json({ error: 'not-found-or-unavailable' }, { status: 404, headers: cors })
  if (new URL(req.url).searchParams.get('download') === '1') {
    return new Response(v.jws, {
      headers: { ...cors, 'Content-Type': 'application/vc+jwt', 'Content-Disposition': `attachment; filename="hobwell-verification-${v.id}-${v.credential.validFrom.slice(0, 10)}.jwt"` },
    })
  }
  return Response.json(
    { kind: v.kind, jws: v.jws, credential: v.credential, page: verifyUrl(v.id), keys: `${origin}/.well-known/hobwell-keys.json`, check: `${origin}/api/verify/v1` },
    { headers: cors },
  )
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors })
}
