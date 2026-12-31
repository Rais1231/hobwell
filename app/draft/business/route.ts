import { tradesPage } from '@/lib/pages/trades-page'

// The /business page (lib/pages/trades-page.ts), served at /business by the rewrite in next.config.mjs.
export async function GET() {
  return new Response(await tradesPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
