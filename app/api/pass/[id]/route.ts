import { referrerFor } from '@/lib/pass-on'

// The business behind a "Pass this job on" link, for the note on the brief page: its name and trade only.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const referrer = await referrerFor(id).catch(() => null)
  if (!referrer) return Response.json({ error: 'not-found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  return Response.json({ name: referrer.name, trade: referrer.trade }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } })
}
