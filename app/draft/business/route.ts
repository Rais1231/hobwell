import { tradesPage } from '@/lib/pages/trades-page'

// Draft of the redesigned /business page (lib/pages/trades-page.ts). Not indexed; replaces /business at launch.
export async function GET() {
  return new Response(await tradesPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
