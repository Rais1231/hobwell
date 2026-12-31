import { checkSearchPage } from '@/lib/pages/check-search'

// Draft of the redesigned "Check a builder" page (lib/pages/check-search.ts). Not indexed; replaces /check at launch.
export function GET() {
  return new Response(checkSearchPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
