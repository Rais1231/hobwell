import { SERVICES } from '@/lib/credentials'
import { referrerFor } from '@/lib/pass-on'

// A tradesperson's "Pass this job on" link: opens a fresh brief that says who passed it on. An unknown or
// no-longer-eligible link still lands on the brief page, so a customer is never left at a dead end.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const url = new URL(req.url)
  const target = new URL('/brief', url)
  const referrer = await referrerFor(id).catch(() => null)
  if (referrer) {
    target.searchParams.set('via', id)
    const service = url.searchParams.get('service')
    if (service && (SERVICES as readonly string[]).includes(service)) target.searchParams.set('service', service)
  }
  return Response.redirect(target, 302)
}
