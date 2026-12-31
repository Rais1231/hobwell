import { checkSearchPage } from '@/lib/pages/check-search'

// The redesigned "Check a builder" page (lib/pages/check-search.ts), with its search results. Replaces /check at launch.
export function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') ?? ''
  return new Response(checkSearchPage(q), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
