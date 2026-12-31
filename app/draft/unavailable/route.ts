import { unavailablePage } from '@/lib/pages/error-pages'

// Draft of the redesigned service-down page (lib/pages/error-pages.ts). Used for server errors at launch.
export function GET() {
  return new Response(unavailablePage(), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
}
