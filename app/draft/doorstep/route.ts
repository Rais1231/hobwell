import { doorstepPage } from '@/lib/pages/doorstep-page'

// Draft of the redesigned /doorstep page (lib/pages/doorstep-page.ts). Not indexed; replaces it at launch.
export function GET() {
  return new Response(doorstepPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
