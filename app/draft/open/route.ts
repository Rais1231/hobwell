import { openPage } from '@/lib/pages/open-page'

// The rebuilt /open page (lib/pages/open-page.ts), served at /open (next.config.mjs).
// Rollback: point '/open' back at '/hobwell/open.html' in next.config.mjs.
export function GET() {
  return new Response(openPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}
