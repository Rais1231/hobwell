import { rulesPage } from '@/lib/pages/rules-page'

// The rebuilt /rules page (lib/pages/rules-page.ts), served at /rules (next.config.mjs).
// Rollback: point '/rules' back at '/hobwell/rules.html' in next.config.mjs.
export function GET() {
  return new Response(rulesPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}
