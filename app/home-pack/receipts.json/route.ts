import { getUserId } from '@/lib/auth'
import { siteOrigin } from '@/lib/check/public-report'
import { homePack } from '@/lib/home-pack'

// The signed receipts behind the Home Work Pack, as a file a conveyancer's or surveyor's software can check.
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return Response.json({ error: 'signed-out' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } })
  const pack = await homePack(userId)
  if (!pack || !pack.ok) return Response.json({ error: 'unverified' }, { status: 403, headers: { 'Cache-Control': 'private, no-store' } })
  const origin = siteOrigin(req)
  return Response.json(
    {
      about: 'Jobs signed off through Hobwell. Each receipt is a W3C Verifiable Credential (vc+jwt, Ed25519).',
      keys: `${origin}/.well-known/hobwell-keys.json`,
      made: new Date().toISOString(),
      receipts: pack.jobs.filter(j => j.jws).map(j => ({ url: `${origin}/receipt/${j.id}`, jws: j.jws })),
    },
    { headers: { 'Cache-Control': 'private, no-store', 'Content-Disposition': 'attachment; filename="hobwell-home-work-pack.json"' } },
  )
}
