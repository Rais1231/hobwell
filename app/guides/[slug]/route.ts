import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse } from '@/lib/page-template'
import { guidePage } from '@/lib/pages/guides'

// Unknown or draft guides, and links to the old site's guides, go to the guides page.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const html = await guidePage((await params).slug, siteOrigin(req))
  if (!html) return Response.redirect(new URL('/guides', siteOrigin(req)), 307)
  return htmlResponse(html)
}
