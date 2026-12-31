import { contactPage } from '@/lib/pages/company-pages'

// Draft of the redesigned /contact page (lib/pages/company-pages.ts). Not indexed; replaces /contact at launch.
export function GET() {
  return new Response(contactPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
