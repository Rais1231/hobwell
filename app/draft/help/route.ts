import { helpPage } from '@/lib/pages/help-page'

// Draft of the redesigned /help page (lib/pages/help-page.ts). Not indexed; replaces /help at launch.
export function GET() {
  return new Response(helpPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
