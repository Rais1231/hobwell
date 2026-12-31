import { accessibilityPage } from '@/lib/pages/accessibility-page'

// Draft of the redesigned /accessibility page (lib/pages/accessibility-page.ts). Not indexed; replaces it at launch.
export function GET() {
  return new Response(accessibilityPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
