import { unavailablePage } from '@/lib/pages/error-pages'

// Draft of the redesigned "Companies House unavailable" page (lib/pages/error-pages.ts). Shown by the check page at launch.
export function GET() {
  return new Response(unavailablePage('01840419'), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '120' } })
}
