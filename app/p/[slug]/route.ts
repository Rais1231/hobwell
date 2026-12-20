import { siteOrigin } from '@/lib/check/public-report'
import { openTradeById, publicIdFor } from '@/lib/open-standard'
import { userIdForProfileSlug } from '@/lib/profile-slug'

// hobwell.co.uk/p/<slug>: the readable address for a business's public record, which lives at /r/<id> (the one
// canonical page). Only while the business is listed; otherwise a plain not-found.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const userId = await userIdForProfileSlug(slug.toLowerCase()).catch(() => null)
  const id = userId ? publicIdFor(userId) : null
  const listed = id ? await openTradeById(id).catch(() => null) : null
  if (!listed || !id) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
  return Response.redirect(new URL(`/r/${id}`, siteOrigin(req)), 308)
}
