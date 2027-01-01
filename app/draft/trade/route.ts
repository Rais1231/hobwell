import { tradePage } from '@/lib/pages/trade-page'

// The trade dashboard on the new design (lib/pages/trade-page.ts). Not indexed. /trade points here; the old
// /hobwell/trade.html stays in place for rollback.
export function GET() {
  return new Response(tradePage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
