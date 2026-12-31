import { townPage } from '@/lib/pages/local-pages'
import { townBySlug } from '@/lib/towns'

// Draft of the redesigned town pages (lib/pages/local-pages.ts). Not indexed; replaces /<town> at launch.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const town = townBySlug((await params).slug)
  if (!town) return new Response('Not found', { status: 404 })
  return new Response(await townPage(town), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
