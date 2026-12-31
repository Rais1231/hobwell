import { guideBySlug, guidePage } from '@/lib/pages/guide-page'

// Draft guide pages on the new template (lib/pages/guide-page.ts). Not indexed.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const guide = guideBySlug((await params).slug)
  if (!guide) return new Response('Not found', { status: 404 })
  return new Response(guidePage(guide), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
