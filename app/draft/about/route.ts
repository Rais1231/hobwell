import { aboutPage } from '@/lib/pages/company-pages'

// Draft of the redesigned /about page (lib/pages/company-pages.ts). Not indexed; replaces /about at launch.
export function GET() {
  return new Response(aboutPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
